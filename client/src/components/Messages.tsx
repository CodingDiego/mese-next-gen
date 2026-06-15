export interface MessageItem {
  id: string;
  text: string;
}

interface Props {
  messages: MessageItem[];
}

export function Messages({ messages }: Props) {
  if (messages.length === 0) return null;

  return (
    <div className="messages">
      {messages.map((msg) => (
        <div key={msg.id} className="message-item">{msg.text}</div>
      ))}
    </div>
  );
}
