import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import rodavoltLogoOfficial from '../assets/rodavolt-logo-official.png';

const WHATSAPP_URL =
  'https://wa.me/5511999999999?text=Ol%C3%A1!%20Gostaria%20de%20saber%20mais%20sobre%20o%20aluguel%20de%20carros%20el%C3%A9tricos%20da%20RodaVolt.';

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
      { label: 'Conheça o AION UT', href: '#veiculo' },
      { label: 'Simulador de custos', href: '#comparador' },
    ],
  },
  {
    h: 'Suporte',
    items: [
      { label: 'Portal do motorista', href: '/login', isRoute: true },
      { label: 'Quero alugar', href: '/quero-alugar', isRoute: true },
      { label: 'WhatsApp', href: WHATSAPP_URL, external: true },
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
          <h4 className="text-[13px] font-bold text-white mb-4">Receba novidades</h4>
          <div className="flex border border-[#94B8FF]/18 rounded-xl overflow-hidden bg-[#0B1324]">
            <input
              placeholder="Seu melhor e-mail"
              aria-label="Seu melhor e-mail"
              type="email"
              disabled
              className="min-w-0 flex-1 bg-transparent border-0 outline-none text-white placeholder:text-[#64748B] px-4 py-2.5 text-[13.5px]"
            />
            <button
              type="button"
              disabled
              aria-label="Cadastro de novidades em preparação"
              className="shrink-0 w-12 flex items-center justify-center bg-[#2389FF]/60 text-white cursor-not-allowed"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-[#64748B] mt-2">Cadastro de novidades em preparação.</p>
        </div>
      </div>

      <div className="border-t border-[#94B8FF]/10 text-center text-[#64748B] text-[12.5px] py-5">
        © {new Date().getFullYear()} RodaVolt. Todos os direitos reservados.
      </div>
    </div>
  </footer>
  );
};

export default Footer;
