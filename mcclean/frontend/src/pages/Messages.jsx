import { useState, useEffect, useRef } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import api from '../utils/api'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'
import Navbar from '../components/layout/Navbar'
import { format, isToday, isYesterday } from 'date-fns'
import { PaperAirplaneIcon, ChatBubbleLeftIcon } from '@heroicons/react/24/outline'

function formatTime(date) {
  const d = new Date(date)
  if (isToday(d)) return format(d, 'h:mm a')
  if (isYesterday(d)) return 'Yesterday'
  return format(d, 'MMM d')
}

export default function Messages() {
  const { conversationId } = useParams()
  const { user } = useAuth()
  const { socket } = useSocket()
  const navigate = useNavigate()
  const [conversations, setConversations] = useState([])
  const [messages, setMessages] = useState([])
  const [activeConv, setActiveConv] = useState(null)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })

  useEffect(() => {
    api.get('/messages/conversations').then(r => {
      setConversations(r.data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (conversationId) loadConversation(conversationId)
  }, [conversationId])

  useEffect(() => { scrollToBottom() }, [messages])

  useEffect(() => {
    if (!socket) return
    socket.on('new_message', (msg) => {
      if (msg.conversation_id === activeConv?.id) {
        setMessages(prev => [...prev, msg])
      }
      // Update conversation list preview
      setConversations(prev => prev.map(c =>
        c.id === msg.conversation_id ? { ...c, last_message: msg.content, last_message_at: msg.created_at } : c
      ))
    })
    return () => socket.off('new_message')
  }, [socket, activeConv])

  const loadConversation = async (convId) => {
    try {
      const res = await api.get(`/messages/conversations/${convId}`)
      setActiveConv(res.data.conversation)
      setMessages(res.data.messages)
      socket?.emit('join_conversation', convId)
      navigate(`/messages/${convId}`, { replace: true })
    } catch {}
  }

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!input.trim() || !activeConv) return
    const content = input.trim()
    setInput('')

    // Optimistic update
    const tempMsg = {
      id: `temp-${Date.now()}`, conversation_id: activeConv.id,
      sender_id: user.id, content,
      first_name: user.first_name, last_name: user.last_name,
      created_at: new Date().toISOString()
    }
    setMessages(prev => [...prev, tempMsg])

    socket?.emit('send_message', { conversation_id: activeConv.id, content })
  }

  const otherName = (conv) => {
    if (!conv) return ''
    return user?.role === 'customer' ? conv.cleaner_name : conv.customer_name
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <div className="flex-1 flex overflow-hidden max-w-6xl w-full mx-auto px-4 py-6 gap-4" style={{ height: 'calc(100vh - 4rem)' }}>

        {/* Conversations list */}
        <div className="w-80 flex-shrink-0 bg-white rounded-2xl border border-gray-100 overflow-hidden flex flex-col">
          <div className="p-4 border-b border-gray-100">
            <h2 className="font-display font-bold text-lg">Messages</h2>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="p-4 space-y-3">
                {[1,2,3].map(i => <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />)}
              </div>
            ) : conversations.length === 0 ? (
              <div className="text-center py-12 px-4">
                <ChatBubbleLeftIcon className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-400">No conversations yet</p>
              </div>
            ) : (
              conversations.map(conv => (
                <button key={conv.id} onClick={() => loadConversation(conv.id)}
                        className={`w-full p-4 flex items-start gap-3 hover:bg-gray-50 transition-colors text-left border-b border-gray-50 ${activeConv?.id === conv.id ? 'bg-teal-50' : ''}`}>
                  <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-teal-700 text-sm font-bold">{otherName(conv)?.[0]}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline gap-1">
                      <p className="font-semibold text-sm text-gray-900 truncate">{otherName(conv)}</p>
                      <span className="text-xs text-gray-400 flex-shrink-0">
                        {conv.last_message_at ? formatTime(conv.last_message_at) : ''}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 truncate mt-0.5">{conv.service_name}</p>
                    <p className="text-xs text-gray-500 truncate mt-0.5">{conv.last_message || 'No messages yet'}</p>
                    {conv.unread_count > 0 && (
                      <span className="inline-block mt-1 bg-teal-600 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
                        {conv.unread_count}
                      </span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Chat window */}
        <div className="flex-1 bg-white rounded-2xl border border-gray-100 overflow-hidden flex flex-col">
          {activeConv ? (
            <>
              {/* Chat header */}
              <div className="p-4 border-b border-gray-100 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-teal-100 flex items-center justify-center">
                  <span className="text-teal-700 text-sm font-bold">{otherName(activeConv)?.[0]}</span>
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{otherName(activeConv)}</p>
                  <Link to={`/bookings/${activeConv.booking_id}`} className="text-xs text-teal-600 hover:underline">
                    View booking →
                  </Link>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map(msg => {
                  const isMe = msg.sender_id === user?.id
                  return (
                    <div key={msg.id} className={`flex gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}>
                      {!isMe && (
                        <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0 mt-1">
                          <span className="text-xs font-bold text-gray-500">{msg.first_name?.[0]}</span>
                        </div>
                      )}
                      <div className={`max-w-xs lg:max-w-md ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                        <div className={`px-4 py-2.5 rounded-2xl text-sm ${
                          isMe ? 'bg-teal-600 text-white rounded-br-sm' : 'bg-gray-100 text-gray-900 rounded-bl-sm'
                        }`}>
                          {msg.content}
                        </div>
                        <span className="text-xs text-gray-400 mt-1 px-1">{formatTime(msg.created_at)}</span>
                      </div>
                    </div>
                  )
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <form onSubmit={sendMessage} className="p-4 border-t border-gray-100 flex gap-2">
                <input
                  type="text" value={input} onChange={e => setInput(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
                />
                <button type="submit" disabled={!input.trim()}
                        className="w-10 h-10 bg-teal-600 rounded-xl flex items-center justify-center hover:bg-teal-700 transition-colors disabled:opacity-50">
                  <PaperAirplaneIcon className="w-4 h-4 text-white" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <ChatBubbleLeftIcon className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                <p className="text-gray-400 font-medium">Select a conversation</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
