'use client'

import { useAuth } from '@/context/AuthContext';
import api from '@/lib/axios';
import { User } from '@/types';
import { ArrowLeft, Info, MoreVertical, Paperclip, Phone, Search, Send, Smile, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { io, Socket } from 'socket.io-client';

const Picker = dynamic(() => import('emoji-picker-react'), { ssr: false });

interface Message {
    _id: string;
    sender: string; // ID
    recipient: string; // ID
    content: string;
    createdAt: string;
}

interface Conversation {
    user: {
        _id: string;
        username: string;
    };
    lastMessage: string;
    timestamp: string;
}

// --- Configuration ---
const SOCKET_URL = "http://localhost:8080";

export default function InboxContent() {
    // --- State ---
    const { user: currentUser } = useAuth();
    const searchParams = useSearchParams();
    const [socket, setSocket] = useState<Socket | null>(null);
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [messages, setMessages] = useState<Message[]>([]);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [newMessage, setNewMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const emojiPickerRef = useRef<HTMLDivElement>(null);

    // --- 1. Initialization & Socket Connection ---
    useEffect(() => {
        if (!currentUser) return;

        const newSocket = io(SOCKET_URL);
        // Join a specific room based on User ID so backend can send private messages
        newSocket.emit("join_room", currentUser._id);

        setSocket(newSocket);

        return () => {
            newSocket.disconnect();
        };
    }, [currentUser]);

    // --- 2. Real-time Message Listener ---
    useEffect(() => {
        if (!socket) return;

        socket.on('receive_message', (message: Message) => {

            if (selectedUser && (message.sender === selectedUser._id || message.recipient === selectedUser._id)) {
                setMessages((prev) => [...prev, message]);
                scrollToBottom();
            }
            // Refresh sidebar to show new last message
            fetchConversations();
        });

        return () => {
            socket.off('receive_message');
        };
    }, [socket, selectedUser]);

    // --- 3. Fetch Conversations (Sidebar) ---
    const fetchConversations = async () => {
        try {
            const { data } = await api.get(`/chat/conversations`);
            setConversations(data);
        } catch (error) {
            console.error("Error fetching conversations:", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (currentUser) fetchConversations();
    }, [currentUser]);

    useEffect(() => {
        const targetUserId = searchParams.get('userId');

        if (targetUserId && currentUser && !isLoading) {
            // Check if conversation exists
            const existingConv = conversations.find(c => c.user._id === targetUserId);

            if (existingConv) {
                setSelectedUser(existingConv.user as User);
            } else {
                // If new conversation, fetch user details to display blank chat
                api.get(`/users/${targetUserId}`)
                    .then(res => {
                        setSelectedUser(res.data);
                        // On mobile, close sidebar to show chat
                        if (window.innerWidth < 768) setIsSidebarOpen(false);
                    })
                    .catch(() => toast.error("User not found"));
            }
        }
    }, [searchParams, currentUser, conversations, isLoading]);

    useEffect(() => {
        if (!selectedUser) return;

        const fetchHistory = async () => {
            try {
                const { data } = await api.get(`/chat/${selectedUser._id}`);
                setMessages(data);
                scrollToBottom();
                if (window.innerWidth < 768) setIsSidebarOpen(false);
            } catch (error) {
                console.error("Error fetching history:", error);
                toast.error("Could not load message history");
            }
        };

        fetchHistory();
    }, [selectedUser]);

    // --- 5. Helpers ---
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !socket || !selectedUser || !currentUser) return;

        const messagePayload = {
            sender: currentUser._id,
            recipient: selectedUser._id,
            senderName: currentUser.username,
            content: newMessage,
            createdAt: new Date().toISOString()
        };

        socket.emit('send_message', messagePayload);

        setMessages((prev) => [...prev, {
            _id: Date.now().toString(),
            sender: currentUser._id,
            recipient: selectedUser._id,
            content: newMessage,
            createdAt: new Date().toISOString()
        }]);

        setNewMessage("");
        scrollToBottom();
        setTimeout(fetchConversations, 500);
    };

    const onEmojiClick = (emojiObject: any) => {
        setNewMessage(prev => prev + emojiObject.emoji);
        inputRef.current?.focus();
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                emojiPickerRef.current &&
                !emojiPickerRef.current.contains(event.target as Node) &&
                inputRef.current &&
                !inputRef.current.contains(event.target as Node)
            ) {
                setShowEmojiPicker(false);
            }
        };

        if (showEmojiPicker) {
            document.addEventListener('mousedown', handleClickOutside);
        } else {
            document.removeEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showEmojiPicker]);

    const formatTime = (isoString: string) => {
        const date = new Date(isoString);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    // --- Render ---
    return (
        <div className="flex h-screen pt-20 bg-[#FAFAFA] font-sans text-deepNavy overflow-hidden">

            {/* --- Sidebar (Conversations) --- */}
            <aside className={`
                bg-white border-r border-gray-200 flex flex-col transition-transform duration-300 z-30
                fixed inset-y-0 left-0 w-full pt-20 md:pt-0
                ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
                md:relative md:translate-x-0 md:w-1/3 lg:w-1/4
            `}>

                {/* Header */}
                <div className="h-20 flex items-center px-6 border-b border-gray-100 shrink-0">
                    <span className="font-serif text-2xl font-bold tracking-wider">Inbox</span>

                    {/* MOBILE CLOSE BUTTON (Fix for trapped user) */}
                    <button
                        onClick={() => setIsSidebarOpen(false)}
                        className="md:hidden ml-auto p-2 text-gray-500 hover:text-deepNavy"
                    >
                        <X size={24} />
                    </button>
                </div>
               

                {/* List */}
                <div className="flex-1 overflow-y-auto no-scrollbar">
                    {isLoading ? (
                        <div className="p-6 text-center text-[#6A6A6A] text-sm animate-pulse">Loading conversations...</div>
                    ) : conversations.length === 0 ? (
                        <div className="p-6 text-center text-[#6A6A6A] text-sm">No messages yet.</div>
                    ) : (
                        conversations.map((conv) => (
                            <div
                                key={conv.user._id}
                                onClick={() => setSelectedUser(conv.user as User)}
                                className={`p-4 border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-all flex gap-4 ${selectedUser?._id === conv.user._id ? 'bg-[#F4ECD8]/30 border-l-4 border-l-goldAccent' : 'border-l-4 border-l-transparent'}`}
                            >
                                {/* Avatar */}
                                <div className="relative w-12 h-12 shrink-0">
                                    <img
                                        src={`https://ui-avatars.com/api/?name=${conv.user.username}&background=0A1A2F&color=fff`}
                                        alt={conv.user.username}
                                        className="w-full h-full rounded-full object-cover border border-gray-100"
                                    />
                                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                                </div>

                                {/* Info */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-baseline mb-1">
                                        <h4 className="font-bold text-deepNavy truncate">{conv.user.username}</h4>
                                        <span className="text-[10px] text-[#6A6A6A]">{new Date(conv.timestamp).toLocaleDateString()}</span>
                                    </div>
                                    <p className="text-sm text-[#6A6A6A] truncate font-light">{conv.lastMessage}</p>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </aside>


            {/* --- Main Chat Window --- */}
            <main className="flex-1 flex flex-col bg-[#FAFAFA] relative">

                {selectedUser ? (
                    <>
                        {/* Chat Header */}
                        <header className="h-20 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0 shadow-sm z-10">
                            <div className="flex items-center gap-4">
                                {/* Mobile Back Button */}
                                <button onClick={() => setIsSidebarOpen(true)} className="md:hidden text-deepNavy">
                                    <ArrowLeft />
                                </button>
                                <img
                                    src={`https://ui-avatars.com/api/?name=${selectedUser.username}&background=0A1A2F&color=fff`}
                                    alt="User"
                                    className="w-10 h-10 rounded-full object-cover"
                                />
                                <div>
                                    <h2 className="font-serif text-lg text-deepNavy font-bold">{selectedUser.username}</h2>
                                    <div className="flex items-center gap-2 text-xs text-[#6A6A6A]">
                                        <span className="w-2 h-2 bg-green-500 rounded-full"></span> Online
                                    </div>
                                </div>
                            </div>

                            <div className="flex gap-4 text-deepNavy">
                                <button className="hover:text-deepNavy transition-colors"><Phone size={20} /></button>
                                <button className="hover:text-deepNavy transition-colors"><Info size={20} /></button>
                            </div>
                        </header>

                        {/* Messages Area */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-6" style={{ backgroundImage: 'radial-gradient(#D4AF37 0.5px, transparent 0.5px)', backgroundSize: '20px 20px', backgroundColor: '#FAFAFA' }}>

                            <div className="text-center text-xs text-[#6A6A6A] uppercase tracking-widest my-4">
                                <span>Conversation Started</span>
                            </div>

                            {messages.map((msg, index) => {
                                const isMe = msg.sender === currentUser?._id;
                                return (
                                    <div key={index} className={`flex w-full ${isMe ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`max-w-[70%] md:max-w-[60%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                                            <div
                                                className={`px-5 py-3 rounded-2xl shadow-sm text-sm leading-relaxed relative ${isMe
                                                    ? 'bg-deepNavy text-white rounded-br-none'
                                                    : 'bg-white text-deepNavy border border-gray-100 rounded-bl-none'
                                                    }`}
                                            >
                                                {msg.content}
                                            </div>
                                            <span className="text-[10px] text-[#6A6A6A] mt-1 px-1">
                                                {formatTime(msg.createdAt)}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                            <div ref={messagesEndRef} />
                        </div>

                        <div className="bg-white border-t border-gray-200 px-4 py-5 shrink-0 relative">
                            {/* Emoji Picker */}
                            {showEmojiPicker && (
                                <div className="absolute bottom-20 left-4 right-auto z-50" ref={emojiPickerRef}>
                                    <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden">
                                        <Picker onEmojiClick={onEmojiClick} />
                                    </div>
                                </div>
                            )}

                            <form onSubmit={handleSendMessage} className="flex items-center gap-3 max-w-5xl mx-auto">
                                {/* Emoji Button */}
                                <button
                                    type="button"
                                    onClick={() => setShowEmojiPicker(prev => !prev)}
                                    className="text-[#6A6A6A] hover:text-goldAccent transition-colors p-3 rounded-full hover:bg-creamWhite"
                                >
                                    <Smile size={22} />
                                </button>

                                {/* Enhanced Input */}
                                <div className="flex-1 relative">
                                    <input
                                        ref={inputRef}
                                        type="text"
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        onFocus={() => setShowEmojiPicker(false)}
                                        placeholder="Type a message..."
                                        className="w-full px-6 py-4 bg-[#FAFAFA] rounded-full text-deepNavy placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-goldAccent focus:bg-white transition-all text-base"
                                    />
                                </div>

                                {/* Send Button */}
                                <button
                                    type="submit"
                                    disabled={!newMessage.trim()}
                                    className="bg-deepNavy text-white w-14 h-14 rounded-full flex items-center justify-center hover:bg-goldAccent hover:text-deepNavy transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-deepNavy"
                                >
                                    <Send size={20} />
                                </button>
                            </form>
                        </div>
                    </>
                ) : (
                    // Empty State
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[#FAFAFA]">
                        <div className="w-24 h-24 bg-[#F4ECD8] rounded-full flex items-center justify-center mb-6 animate-pulse">
                            <MoreVertical className="text-deepNavy w-10 h-10" />
                        </div>
                        <h2 className="font-serif text-3xl text-deepNavy mb-2">Your Inbox</h2>
                        <p className="text-[#6A6A6A] max-w-sm">Select a conversation from the sidebar to start messaging your host or guest.</p>
                    </div>
                )}

            </main>

        </div>
    );
}