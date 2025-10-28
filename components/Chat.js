'use client';
import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import styles from '../styles/Chat.module.css';

export default function Chat() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Xin chào! Tôi có thể giúp gì cho bạn?' }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamingThinking, setStreamingThinking] = useState('');
  const [streamingAnswer, setStreamingAnswer] = useState('');
  const [isThinkingCollapsed, setIsThinkingCollapsed] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [userId, setUserId] = useState('default');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingThinking, streamingAnswer, isThinkingCollapsed]);

  // Auto-collapse thinking when answering starts
  useEffect(() => {
    if (streamingAnswer && streamingThinking && !isThinkingCollapsed) {
      setIsThinkingCollapsed(true);
    }
  }, [streamingAnswer, streamingThinking]);

  
  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage = { role: 'user', content: inputMessage };
    const newMessages = [...messages, userMessage];

    setMessages(newMessages);
    setInputMessage('');
    setIsLoading(true);
    // Reset streaming states for new message
    setStreamingThinking('');
    setStreamingAnswer('');
    setIsThinkingCollapsed(false);
    setIsCompleted(false);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: inputMessage,
          conversationHistory: messages.slice(1), // Exclude initial greeting (already filtered, no thinking)
          userId: userId
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedThinking = '';
      let accumulatedAnswer = '';

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);

            if (data === '[DONE]') {
              // Streaming finished - only save answer to messages, not thinking
              const assistantMessage = {
                role: 'assistant',
                content: accumulatedAnswer || accumulatedThinking // Fallback to thinking if no answer
              };
              setMessages([...newMessages, assistantMessage]);
              setIsCompleted(true);
              // Don't clear streaming states to keep UI consistent
              break;
            }

            try {
              const parsed = JSON.parse(data);

              // Handle phase change
              if (parsed.phase === 'answering') {
                continue;
              }

              // Handle thinking content
              if (parsed.type === 'thinking' && parsed.content) {
                accumulatedThinking += parsed.content;
                setStreamingThinking(accumulatedThinking);
              }

              // Handle answering content
              if (parsed.type === 'answering' && parsed.content) {
                accumulatedAnswer += parsed.content;
                setStreamingAnswer(accumulatedAnswer);
              }

              if (parsed.error) {
                throw new Error(parsed.error);
              }
            } catch (e) {
              // Ignore JSON parse errors for malformed chunks
              console.warn('Failed to parse chunk:', data);
            }
          }
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = {
        role: 'assistant',
        content: 'Xin lỗi, đã có lỗi xảy ra. Vui lòng thử lại.'
      };
      setMessages([...newMessages, errorMessage]);
    } finally {
      setIsLoading(false);
      // Don't clear streaming states to keep UI consistent
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className={styles.chatContainer}>
      <div className={styles.header}>
        <h1>🤖 AI Chat Assistant</h1>
      </div>

      <div className={styles.messagesContainer}>
        {messages.map((message, index) => (
          <div
            key={index}
            className={`${styles.message} ${
              message.role === 'user' ? styles.userMessage : styles.assistantMessage
            }`}
          >
            <div className={styles.messageContent}>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            </div>
          </div>
        ))}

        {/* Thinking section */}
        {streamingThinking && (
          <div className={`${styles.message} ${styles.assistantMessage}`}>
            {streamingAnswer ? (
              // When answering exists, show thinking as collapsible
              <div className={`${styles.collapsibleThinking} ${isThinkingCollapsed ? styles.collapsed : styles.expanded}`}>
                <button
                  className={styles.toggleButton}
                  onClick={() => setIsThinkingCollapsed(!isThinkingCollapsed)}
                  aria-expanded={!isThinkingCollapsed}
                  aria-label="Toggle thinking section"
                >
                  <span className={styles.toggleIcon}>
                    {isThinkingCollapsed ? '▶' : '▼'}
                  </span>
                  <span className={styles.toggleText}>
                    🧠 Luồng suy nghĩ {isThinkingCollapsed ? '(Click để mở)' : '(Click để thu gọn)'}
                  </span>
                  <span className={styles.thinkingLength}>
                    ({streamingThinking.length} ký tự)
                  </span>
                </button>

                <div className={`${styles.thinkingPanel} ${isThinkingCollapsed ? styles.hidden : styles.visible}`}>
                  <div className={styles.thinkingContentMini}>
                    <div className={styles.thinkingTextMini}>
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {streamingThinking}
                      </ReactMarkdown>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              // When only thinking exists, show full thinking section
              <div className={`${styles.messageContent} ${styles.thinkingContent}`}>
                <div className={styles.phaseHeader}>
                  🧠 <span className={styles.phaseLabel}>{isCompleted && !streamingAnswer ? 'Đã suy nghĩ' : 'Đang suy nghĩ...'}</span>
                </div>
                <div className={styles.thinkingText}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {streamingThinking}
                  </ReactMarkdown>
                  {!isCompleted && <span className={styles.thinkingCursor}>✨</span>}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Answering section */}
        {streamingAnswer && (
          <div className={`${styles.message} ${styles.assistantMessage}`}>
            <div className={`${styles.messageContent} ${styles.answeringContent}`}>
              <div className={styles.phaseHeader}>
                💬 <span className={styles.phaseLabel}>{isCompleted ? 'Đã hoàn thành' : 'Đang trả lời...'}</span>
              </div>
              <div className={styles.answeringText}>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {streamingAnswer}
                </ReactMarkdown>
                {!isCompleted && <span className={styles.answeringCursor}>|</span>}
              </div>
            </div>
          </div>
        )}

        {/* Loading indicator */}
        {isLoading && !streamingThinking && !streamingAnswer && (
          <div className={`${styles.message} ${styles.assistantMessage}`}>
            <div className={styles.messageContent}>
              <div className={styles.typingIndicator}>
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className={styles.inputContainer}>
        <textarea
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Nhập tin nhắn của bạn..."
          className={styles.textInput}
          rows={1}
          disabled={isLoading}
        />
        <button
          onClick={sendMessage}
          disabled={isLoading || !inputMessage.trim()}
          className={styles.sendButton}
        >
          {isLoading ? '...' : 'Gửi'}
        </button>
      </div>
    </div>
  );
}