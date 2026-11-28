import { useCallback, useEffect, useRef, useState } from 'react';
import { requestChat } from '../services/chatService.js';
import { LIMITS } from '../utils/constants.js';
import { getAqiCategory } from '../utils/aqiCategories.js';
import { translate } from '../data/translations.js';

function localReply(message, aqi, profile, language) {
  const category = getAqiCategory(aqi?.usAqi ?? 0);
  const question = message.toLowerCase();
  const name = profile?.namedMembers?.[0]?.name;
  const localized = (key, fallback) => {
    const value = translate(language, key);
    return value === key ? fallback : value;
  };

  if (/purifier|cadr|room|filter/.test(question)) {
    return localized(
      'chat.fallbackPurifier',
      'Match the purifier CADR to the room volume. Aim for about 4.8 air changes per hour and use the calculator for a room-specific estimate.',
    );
  }
  if (/outside|play|school|walk|park/.test(question)) {
    return localized(
      'chat.fallbackOutdoor',
      `${category.label} air: keep outdoor time short, choose cleaner forecast windows, and avoid busy roads.${name ? ` Check ${name}'s sensitivity before heading out.` : ''}`,
    );
  }
  if (/mask|n95|ffp2/.test(question)) {
    return localized(
      'chat.fallbackMask',
      'A well-fitting N95 or FFP2 can reduce particle exposure, but it does not replace cleaner-air choices. Masks are not suitable for infants.',
    );
  }
  if (/plant|ventilat|window|incense|cook/.test(question)) {
    return localized(
      'chat.fallbackIndoor',
      'Ventilate only when outdoor air is cleaner, use kitchen exhaust, avoid incense and frying smoke, and damp-mop. Indoor plants alone do not meaningfully clean room air.',
    );
  }
  return localized(
    'chat.fallbackGeneral',
    `${category.label} air today. Use the personalized plan for outdoor windows, cleaner travel, and indoor filtration. For symptoms or medical concerns, contact a qualified clinician.`,
  );
}

/**
 * Manage chat messages and rule-based offline replies.
 * @param {{current:object}|null} airQuality
 * @param {object} profile
 * @param {string} language
 * @returns {object}
 */
export function useChat(airQuality, profile, language) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const messagesRef = useRef(messages);
  const controllerRef = useRef(null);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const sendMessage = useCallback(
    async (rawContent) => {
      const content = rawContent.trim().slice(0, LIMITS.MAX_MESSAGE_LENGTH);
      if (!content || loading) return;
      const nextMessages = [...messagesRef.current, { role: 'user', content }].slice(
        -LIMITS.MAX_CHAT_MESSAGES,
      );
      messagesRef.current = nextMessages;
      setMessages(nextMessages);
      setLoading(true);
      setError('');
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;

      try {
        const result = await requestChat(
          {
            messages: nextMessages,
            aqi: airQuality?.current || { usAqi: null },
            profile,
            language,
          },
          { signal: controller.signal },
        );
        const updated = [...nextMessages, { role: 'assistant', content: result.reply }].slice(
          -LIMITS.MAX_CHAT_MESSAGES,
        );
        messagesRef.current = updated;
        setMessages(updated);
      } catch (requestError) {
        if (requestError.name === 'AbortError') return;
        const reply = localReply(content, airQuality?.current, profile, language);
        const updated = [...nextMessages, { role: 'assistant', content: reply }].slice(
          -LIMITS.MAX_CHAT_MESSAGES,
        );
        messagesRef.current = updated;
        setMessages(updated);
        setError('Live assistance is unavailable. Showing a rule-based answer.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [airQuality, language, loading, profile],
  );

  useEffect(() => () => controllerRef.current?.abort(), []);

  return { messages, loading, error, sendMessage };
}
