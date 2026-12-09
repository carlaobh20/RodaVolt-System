import { MessageCircle } from 'lucide-react';
import { linkWhatsApp } from '@/config/empresa';

// Botão flutuante de WhatsApp. Só aparece quando o número oficial está configurado
// (VITE_EMPRESA_WHATSAPP) — nunca aponta para um número de exemplo.
const WhatsAppButton = () => {
  const whatsappUrl = linkWhatsApp();
  if (!whatsappUrl) return null;

  return (
    <a
      aria-label="Falar com a RodaVolt pelo WhatsApp"
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="pc-whatsapp fixed bottom-6 right-6 z-50 w-14 h-14 bg-[#25D366] rounded-full flex items-center justify-center shadow-lg hover:shadow-xl transition-shadow hover:scale-110 active:scale-95 transition-transform"
    >
      <MessageCircle className="w-7 h-7 text-white" />
      <span className="pc-whatsapp-label">Falar pelo WhatsApp</span>
      <span className="absolute inset-0 rounded-full bg-[#25D366] animate-ping opacity-30" />
    </a>
  );
};

export default WhatsAppButton;
