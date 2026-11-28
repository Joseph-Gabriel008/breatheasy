import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useChat } from '../hooks/useChat.js';
import { LIMITS } from '../utils/constants.js';
import { Disclaimer } from './Disclaimer.jsx';
import { Icon } from './Icon.jsx';

const suggestionKeys = [
  'chat.suggest.play',
  'chat.suggest.purifier',
  'chat.suggest.commute',
  'chat.suggest.windows',
];

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]',
  '[contenteditable="true"]',
].join(',');

/**
 * Find controls that can receive keyboard focus inside the dialog.
 * @param {HTMLElement} dialog
 * @returns {HTMLElement[]}
 */
function getFocusableElements(dialog) {
  return Array.from(dialog.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (element) =>
      element.tabIndex >= 0 && !element.hidden && element.getAttribute('aria-hidden') !== 'true',
  );
}

/**
 * Accessible AI chat modal with safe offline answers.
 * @param {{airQuality:object,profile:object,language:string,t:Function,onClose:Function}} props
 * @returns {JSX.Element}
 */
export function ChatPanel({ airQuality, profile, language, t, onClose }) {
  const [input, setInput] = useState('');
  const { messages, loading, error, sendMessage } = useChat(airQuality, profile, language);
  const titleId = useId();
  const inputId = useId();
  const inputRef = useRef(null);
  const endRef = useRef(null);
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    inputRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current?.();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusableElements = getFocusableElements(dialog);
      if (focusableElements.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const currentIndex = focusableElements.indexOf(document.activeElement);
      let nextIndex;
      if (event.shiftKey) {
        nextIndex = currentIndex <= 0 ? focusableElements.length - 1 : currentIndex - 1;
      } else {
        nextIndex = currentIndex >= focusableElements.length - 1 ? 0 : currentIndex + 1;
      }
      event.preventDefault();
      focusableElements[nextIndex].focus();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused?.isConnected && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  }, [messages, loading]);

  const submit = (event) => {
    event.preventDefault();
    if (!input.trim() || loading) return;
    sendMessage(input);
    setInput('');
  };

  return (
    <>
      <div aria-hidden="true" className="chat-backdrop" onClick={onClose} />
      <aside
        aria-labelledby={titleId}
        aria-modal="true"
        className="chat-panel"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <div className="chat-header">
          <div className="chat-brand">
            <span className="chat-brand-icon">
              <Icon name="spark" size={20} />
            </span>
            <div>
              <h2 id={titleId}>{t('chat.title')}</h2>
              <p>{t('chat.subtitle')}</p>
            </div>
          </div>
          <button
            aria-label={t('common.close')}
            className="icon-button"
            onClick={onClose}
            type="button"
          >
            <Icon name="close" size={21} />
          </button>
        </div>

        <div aria-busy={loading} className="chat-body">
          <div aria-live="polite" className="chat-log" role="log">
            {messages.length === 0 && (
              <div className="chat-welcome">
                <div className="chat-welcome-icon">
                  <Icon name="wind" size={28} />
                </div>
                <h3>{t('chat.welcome')}</h3>
                <p>{t('chat.help')}</p>
                <div className="suggestion-list">
                  {suggestionKeys.map((key) => (
                    <button
                      className="suggestion-chip"
                      disabled={loading}
                      key={key}
                      onClick={() => {
                        if (!loading) sendMessage(t(key));
                      }}
                      type="button"
                    >
                      {t(key)}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((message, index) => (
              <div className={`chat-message is-${message.role}`} key={`${message.role}-${index}`}>
                <span className="message-avatar">
                  {message.role === 'assistant' ? <Icon name="spark" size={16} /> : t('chat.you')}
                </span>
                <p>{message.content}</p>
              </div>
            ))}
            {loading && (
              <div className="typing-indicator" role="status">
                <span />
                <span />
                <span />
                <span className="sr-only">{t('chat.typing')}</span>
              </div>
            )}
            {error && (
              <p className="chat-error" role="status">
                {error}
              </p>
            )}
            <div ref={endRef} />
          </div>
        </div>

        <form className="chat-composer" onSubmit={submit}>
          <label className="sr-only" htmlFor={inputId}>
            {t('chat.label')}
          </label>
          <textarea
            id={inputId}
            maxLength={LIMITS.MAX_MESSAGE_LENGTH}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                submit(event);
              }
            }}
            placeholder={t('chat.placeholder')}
            ref={inputRef}
            rows={2}
            value={input}
          />
          <div className="composer-footer">
            <span>
              {input.length}/{LIMITS.MAX_MESSAGE_LENGTH}
            </span>
            <button
              aria-label={t('chat.send')}
              className="button button-primary button-icon"
              disabled={!input.trim() || loading}
              type="submit"
            >
              <Icon name="chat" size={18} />
            </button>
          </div>
        </form>
        <div className="chat-disclaimer">
          <Disclaimer compact t={t} />
        </div>
      </aside>
    </>
  );
}
