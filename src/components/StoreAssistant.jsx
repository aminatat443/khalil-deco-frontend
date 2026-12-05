import { useEffect, useRef, useState } from 'react';
import api from '../api.js';

const welcome = "Bonjour ! Je suis l'assistant Khalil Déco. Posez-moi une question sur la livraison, les retours, le paiement ou votre compte.";

export default function StoreAssistant({ phone }) {
  const [configuredPhone, setConfiguredPhone] = useState(phone);
  const [menuOpen, setMenuOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const [whatsappMessage, setWhatsappMessage] = useState('');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const [messages, setMessages] = useState([{ role: 'assistant', content: welcome }]);
  const scrollArea = useRef(null);

  useEffect(() => {
    if (phone !== undefined) {
      setConfiguredPhone(phone);
      return undefined;
    }

    let active = true;
    api.get('/storefront/contact')
      .then(({ data }) => {
        if (active) setConfiguredPhone(data.whatsappPhone);
      })
      .catch((error) => {
        if (active) console.error('Impossible de charger le numéro WhatsApp.', error);
      });

    return () => {
      active = false;
    };
  }, [phone]);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return undefined;
    const update = () => setKeyboardOffset(Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop));
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    update();
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, []);

  useEffect(() => {
    if (scrollArea.current) scrollArea.current.scrollTop = scrollArea.current.scrollHeight;
  }, [messages, sending]);

  const whatsappNumber = (configuredPhone || '76 932 19 02').replace(/\D/g, '');
  const whatsappDigits = whatsappNumber.length === 9 ? `221${whatsappNumber}` : whatsappNumber;

  const sendWhatsapp = (event) => {
    event.preventDefault();
    const text = whatsappMessage.trim();
    if (!text) return;
    window.open(`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    setWhatsappOpen(false);
  };

  const send = async (event) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    const nextMessages = [...messages, { role: 'user', content: text }];
    setMessages(nextMessages);
    setInput('');
    setSending(true);
    try {
      const { data } = await api.post('/assistant/message', { messages: nextMessages });
      setMessages((items) => [...items, { role: 'assistant', content: data.reply }]);
    } catch (error) {
      const reply = error.response?.data?.reply || 'Une erreur est survenue. Réessayez.';
      setMessages((items) => [...items, { role: 'assistant', content: reply }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div onClick={() => setMenuOpen(false)} className="fixed bottom-16 right-6 z-[80]">
      {menuOpen && (
        <div onClick={(event) => event.stopPropagation()} className="absolute bottom-[4.5rem] right-0 flex flex-col items-end gap-3">
          <button type="button" onClick={() => { setWhatsappOpen(true); setMenuOpen(false); }} className="group flex items-center gap-3">
            <span className="bg-white px-3 py-1.5 text-xs font-medium text-secondary-shade shadow-md">WhatsApp</span>
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-lg text-white shadow-lg transition group-hover:scale-105"><i className="fa-brands fa-whatsapp" /></span>
          </button>
          <button type="button" onClick={() => { setChatOpen(true); setMenuOpen(false); }} className="group flex items-center gap-3">
            <span className="bg-white px-3 py-1.5 text-xs font-medium text-secondary-shade shadow-md">Assistant</span>
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary-shade text-lg text-white shadow-lg transition group-hover:scale-105"><i className="fa-solid fa-comment-dots" /></span>
          </button>
        </div>
      )}
      <button type="button" onClick={(event) => { event.stopPropagation(); if (chatOpen) setChatOpen(false); else if (whatsappOpen) setWhatsappOpen(false); else setMenuOpen((open) => !open); }} aria-label="Aide" className="relative z-[81] flex h-14 w-14 items-center justify-center rounded-full bg-primary text-xl text-white shadow-lg transition hover:bg-primary-shade">
        <i className={`fa-solid ${menuOpen || chatOpen ? 'fa-xmark' : 'fa-circle-question'}`} />
      </button>
      {whatsappOpen && (
        <section role="dialog" aria-modal="true" aria-labelledby="whatsapp-title" className="absolute bottom-[4.5rem] right-0 z-[82] flex w-[min(22rem,calc(100vw-3rem))] flex-col border border-secondary-shade/10 bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-[#25D366] px-5 py-4 text-white">
            <p id="whatsapp-title" className="text-sm font-medium">Écrire sur WhatsApp</p>
            <button type="button" onClick={() => setWhatsappOpen(false)} aria-label="Fermer" className="text-white/80 transition hover:text-white"><i className="fa-solid fa-xmark" /></button>
          </div>
          <form onSubmit={sendWhatsapp} className="space-y-3 p-4">
            <textarea autoFocus value={whatsappMessage} onChange={(event) => setWhatsappMessage(event.target.value)} placeholder="Votre message…" rows={4} className="w-full resize-none border border-secondary-shade/20 p-3 text-sm text-secondary-shade outline-none placeholder:text-grey/50 focus:border-[#25D366]" />
            <button type="submit" disabled={!whatsappMessage.trim()} className="flex w-full items-center justify-center gap-2 bg-[#25D366] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#1fb95a] disabled:cursor-not-allowed disabled:opacity-50">
              <i className="fa-brands fa-whatsapp" /> Continuer sur WhatsApp
            </button>
          </form>
        </section>
      )}
      {chatOpen && (
        <section style={keyboardOffset > 0 && window.innerWidth < 640 ? { bottom: `${96 + keyboardOffset}px` } : undefined} className="fixed right-4 top-36 bottom-24 z-[80] flex min-h-0 w-[80vw] max-w-xs flex-col border border-secondary-shade/10 bg-white shadow-2xl sm:absolute sm:bottom-[4.5rem] sm:right-0 sm:top-auto sm:z-auto sm:h-[28rem] sm:w-[22rem] sm:max-w-[calc(100vw-3rem)]">
          <div className="flex shrink-0 items-center justify-between border-b border-secondary-shade/10 bg-secondary-shade px-5 py-4">
            <p className="text-sm font-medium text-white">Assistant Khalil Déco</p>
            <button type="button" onClick={() => setChatOpen(false)} className="text-white/70 transition hover:text-white" aria-label="Fermer"><i className="fa-solid fa-xmark" /></button>
          </div>
          <div ref={scrollArea} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((message, index) => <div key={`${message.role}-${index}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <p className={`max-w-[85%] whitespace-pre-line px-4 py-2.5 text-sm ${message.role === 'user' ? 'bg-secondary-shade text-white' : 'bg-grey-tint text-secondary-shade'}`}>{message.content}</p>
            </div>)}
            {sending && <div className="flex justify-start"><p className="bg-grey-tint px-4 py-2.5 text-sm text-grey"><i className="fa-solid fa-ellipsis fa-fade" /></p></div>}
          </div>
          <form onSubmit={send} className="flex shrink-0 items-center gap-2 border-t border-secondary-shade/10 p-3">
            <input type="text" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Posez votre question…" disabled={sending} className="w-full border-b border-secondary-shade/20 bg-transparent px-1 py-2 text-sm text-secondary-shade outline-none placeholder:text-grey/50 focus:border-primary disabled:opacity-50" />
            <button type="submit" disabled={sending || !input.trim()} className="flex h-9 w-9 shrink-0 items-center justify-center bg-secondary-shade text-white transition hover:bg-primary disabled:opacity-40" aria-label="Envoyer"><i className="fa-solid fa-arrow-up text-xs" /></button>
          </form>
        </section>
      )}
    </div>
  );
}
