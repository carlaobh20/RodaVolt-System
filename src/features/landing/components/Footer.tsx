import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import rodavoltLogoOfficial from '../assets/rodavolt-logo-official.png';
import { empresa, linkWhatsApp, whatsappFormatado } from '@/config/empresa';

const WHATSAPP_URL = linkWhatsApp();

interface FooterLinkItem {
  label: string;
  href: string;
  isRoute?: boolean;
  external?: boolean;
}

const cols: { h: string; items: FooterLinkItem[] }[] = [
  {
    h: 'Aluguel',
    items: [
      { label: 'Como funciona', href: '#como' },
      { label: 'Planos', href: '#planos' },
      { label: 'Conheça os veículos', href: '#veiculo' },
      { label: 'Simulador de custos', href: '#comparador' },
    ],
  },
  {
    h: 'Suporte',
    items: [
      { label: 'Portal do motorista', href: '/login', isRoute: true },
      { label: 'Quero alugar', href: '/quero-alugar', isRoute: true },
      ...(WHATSAPP_URL ? [{ label: 'WhatsApp', href: WHATSAPP_URL, external: true }] : []),
      { label: 'Perguntas frequentes', href: '#faq' },
    ],
  },
  {
    h: 'Institucional',
    items: [
      { label: 'Por que RodaVolt', href: '#porque' },
      { label: 'App Motorista', href: '#app-motorista' },
      { label: 'Política de privacidade', href: '/politica-privacidade', isRoute: true },
      { label: 'Calculadora rápida', href: '#calculadora' },
    ],
  },
];

const Footer = () => {
  return (
    <footer>
      <div className="pc-shell">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1.3fr] gap-8 py-14">
          <div>
            <img
              className="pc-footer-logo"
              src={rodavoltLogoOfficial}
              alt="RodaVolt"
              width={1151}
              height={353}
              loading="lazy"
              decoding="async"
            />
          <p className="text-[#94A3B8] text-[13.5px] mt-3.5 max-w-[230px] leading-relaxed">
            Mobilidade elétrica para motoristas de aplicativo em Maringá.
          </p>
          <ul className="mt-4 space-y-1 text-[12.5px] text-[#94A3B8]">
            {whatsappFormatado() && <li>WhatsApp: {whatsappFormatado()}</li>}
            {empresa.email && (
              <li>
                E-mail:{' '}
                <a href={`mailto:${empresa.email}`} className="hover:text-[#38BDF8]">
                  {empresa.email}
                </a>
              </li>
            )}
            {empresa.endereco && <li>{empresa.endereco}</li>}
          </ul>
        </div>

        {cols.map((c) => (
          <div key={c.h}>
            <h4 className="text-[13px] font-bold text-white mb-4">{c.h}</h4>
            <ul className="space-y-2.5">
              {c.items.map((it) => (
                <li key={it.label}>
                  {it.isRoute ? (
                    <Link
                      to={it.href}
                      className="text-[#94A3B8] hover:text-[#38BDF8] text-[13.5px] transition-colors duration-200"
                    >
                      {it.label}
                    </Link>
                  ) : (
                    <a
                      href={it.href}
                      target={it.external ? '_blank' : undefined}
                      rel={it.external ? 'noopener noreferrer' : undefined}
                      className="text-[#94A3B8] hover:text-[#38BDF8] text-[13.5px] transition-colors duration-200"
                    >
                      {it.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <h4 className="text-[13px] font-bold text-white mb-4">Comece agora</h4>
          <p className="text-[13.5px] text-[#94A3B8] leading-relaxed">
            Entre na fila de espera do B03X (0 km em breve) ou AION UT e passe pela análise em poucos minutos.
          </p>
          <Link to="/quero-alugar" className="rv-btn-electric mt-4 inline-flex">
            Entrar na fila
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="border-t border-[#94B8FF]/10 text-center text-[#64748B] text-[12.5px] py-5">
        © {new Date().getFullYear()} {empresa.razaoSocial || 'RodaVolt'}
        {empresa.cnpj ? ` · CNPJ ${empresa.cnpj}` : ''} · {empresa.cidade}. Todos os direitos reservados.
      </div>
    </div>
  </footer>
  );
};

export default Footer;
