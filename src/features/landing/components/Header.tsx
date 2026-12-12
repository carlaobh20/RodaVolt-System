import { useEffect, useState } from 'react';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import rodavoltLogoOfficial from '../assets/rodavolt-logo-official.png';

const links = [
  ['Planos', '#planos'],
  ['Veículos', '#veiculo'],
  ['Eletroposto', '#eletroposto'],
  ['Comparador', '#comparador'],
  ['App Motorista', '#app-motorista'],
  ['Como funciona', '#como'],
];

const Header = () => {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`pc-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="pc-shell pc-header-row">
        <a className="pc-brand" href="#home" aria-label="RodaVolt — início">
          <img
            className="pc-brand-logo"
            src={rodavoltLogoOfficial}
            alt="RodaVolt"
            width={1151}
            height={353}
            decoding="async"
          />
        </a>
        <nav className="pc-desktop-nav" aria-label="Navegação principal">
          {links.map(([label, href]) => (
            <a href={href} key={href}>
              {label}
            </a>
          ))}
        </nav>
        <a href="#planos" className="pc-header-cta">
          Quero alugar <ArrowUpRight size={15} />
        </a>
        <button
          type="button"
          className="pc-menu-toggle"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <nav id="mobile-navigation" className="pc-mobile-nav" aria-label="Navegação móvel">
          {links.map(([label, href]) => (
            <a href={href} key={href} onClick={() => setOpen(false)}>
              {label}
              <ArrowUpRight size={16} />
            </a>
          ))}
        </nav>
      )}
    </header>
  );
};

export default Header;
