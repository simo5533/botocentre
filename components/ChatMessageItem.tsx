/**
 * Memoized message item component with emerald professional design
 */
import { memo } from "react"
import { motion } from "framer-motion"

type LocalMessage = {
  id: string
  sender: "user" | "assistant"
  text: string
}

interface ChatMessageItemProps {
  message: LocalMessage
  index: number
}

export const ChatMessageItem = memo(function ChatMessageItem({ message, index }: ChatMessageItemProps) {
  const containerClass = message.sender === "user" ? "justify-end" : "justify-start"
  const messageClass = message.sender === "user"
    ? "bg-emerald-500 text-white rounded-br-sm shadow-md"
    : "bg-white border border-emerald-100 text-slate-900 rounded-bl-sm shadow-sm"

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.03, duration: 0.2 }}
      className={`flex ${containerClass}`}
    >
      <motion.div
        whileHover={{ scale: 1.01 }}
        className={`max-w-[85%] px-4 py-3 rounded-2xl ${messageClass}`}
        role="article"
        aria-label={message.sender === "user" ? "Votre message" : "Message de l'assistant"}
      >
        <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">{message.text}</p>
      </motion.div>
    </motion.div>
  )
}, (prevProps, nextProps) => {
  return prevProps.message.id === nextProps.message.id && 
         prevProps.message.text === nextProps.message.text &&
         prevProps.message.sender === nextProps.message.sender
})
