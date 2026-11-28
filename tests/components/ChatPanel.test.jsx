import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatPanel } from '../../src/components/ChatPanel.jsx';
import { requestChat } from '../../src/services/chatService.js';

vi.mock('../../src/services/chatService.js', () => ({ requestChat: vi.fn() }));

const t = (key) => key;
const airQuality = {
  current: { usAqi: 170, pm25: 60 },
  location: { name: 'Delhi' },
};
const profile = { namedMembers: [{ name: 'Aarav', role: 'child' }] };

function deferred() {
  let resolve;
  const promise = new Promise((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

function ChatHarness({ onClose }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} type="button">
        Open chat
      </button>
      {open && (
        <ChatPanel
          airQuality={airQuality}
          language="en"
          onClose={() => {
            onClose();
            setOpen(false);
          }}
          profile={profile}
          t={t}
        />
      )}
    </>
  );
}

describe('ChatPanel', () => {
  beforeEach(() => requestChat.mockReset());

  it('sends a labeled message and shows a typing indicator', async () => {
    const pending = deferred();
    requestChat.mockReturnValue(pending.promise);
    render(
      <ChatPanel airQuality={airQuality} language="en" onClose={vi.fn()} profile={profile} t={t} />,
    );
    const input = screen.getByLabelText('chat.label');
    fireEvent.change(input, { target: { value: 'Can my child play outside?' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByText('Can my child play outside?')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('chat.typing');
    expect(requestChat).toHaveBeenCalledWith(
      expect.objectContaining({
        messages: expect.arrayContaining([{ role: 'user', content: 'Can my child play outside?' }]),
      }),
      expect.any(Object),
    );
    await act(async () => pending.resolve({ reply: 'Use the cleaner forecast window.' }));
  });

  it('renders a rule-based fallback when the API fails', async () => {
    requestChat.mockRejectedValueOnce(new Error('offline'));
    const { container } = render(
      <ChatPanel airQuality={airQuality} language="en" onClose={vi.fn()} profile={profile} t={t} />,
    );
    fireEvent.change(screen.getByLabelText('chat.label'), {
      target: { value: 'Can my 3-year-old play outside?' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'chat.send' }));
    });
    expect(container.querySelector('.chat-message.is-assistant')).toBeInTheDocument();
    expect(
      screen.getByText('Live assistance is unavailable. Showing a rule-based answer.'),
    ).toBeInTheDocument();
  });

  it('uses suggested questions and exposes a polite log', async () => {
    const pending = deferred();
    requestChat.mockReturnValue(pending.promise);
    render(
      <ChatPanel airQuality={airQuality} language="en" onClose={vi.fn()} profile={profile} t={t} />,
    );
    expect(screen.getByRole('log')).toHaveAttribute('aria-live', 'polite');
    fireEvent.click(screen.getByRole('button', { name: 'chat.suggest.purifier' }));
    expect(requestChat).toHaveBeenCalledOnce();
    await act(async () => pending.resolve({ reply: 'Use the room calculator.' }));
  });

  it('renders a labeled modal and closes on Escape or a backdrop click', () => {
    const onClose = vi.fn();
    const { container } = render(
      <ChatPanel airQuality={airQuality} language="en" onClose={onClose} profile={profile} t={t} />,
    );
    const dialog = screen.getByRole('dialog', { name: 'chat.title' });
    const title = screen.getByRole('heading', { name: 'chat.title' });
    const backdrop = container.querySelector('.chat-backdrop');

    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby', title.id);
    expect(backdrop).toHaveAttribute('aria-hidden', 'true');
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();

    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('restores focus and body scrolling when the dialog unmounts', () => {
    const onClose = vi.fn();
    const previousOverflow = document.body.style.overflow;
    render(<ChatHarness onClose={onClose} />);
    const trigger = screen.getByRole('button', { name: 'Open chat' });

    trigger.focus();
    fireEvent.click(trigger);

    expect(screen.getByLabelText('chat.label')).toHaveFocus();
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(document.body.style.overflow).toBe(previousOverflow);
  });

  it('traps Tab and Shift+Tab within the dialog', async () => {
    const user = userEvent.setup();
    render(
      <ChatPanel airQuality={airQuality} language="en" onClose={vi.fn()} profile={profile} t={t} />,
    );
    const input = screen.getByLabelText('chat.label');
    const send = screen.getByRole('button', { name: 'chat.send' });
    const close = screen.getByRole('button', { name: 'common.close' });

    await user.type(input, 'How can we reduce indoor exposure?');
    expect(send).toBeEnabled();
    expect(input).toHaveFocus();

    await user.tab();
    expect(send).toHaveFocus();

    await user.tab();
    expect(close).toHaveFocus();

    await user.tab({ shift: true });
    expect(send).toHaveFocus();
  });
});
