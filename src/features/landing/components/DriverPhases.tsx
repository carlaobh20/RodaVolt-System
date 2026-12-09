import ScrollReveal from './ScrollReveal';

const phases = [
  {
    n: '1',
    t: 'Inscrição online',
    d: 'Você preenche seus dados, escolhe o plano e envia os documentos básicos em poucos minutos, sem deslocamento.',
    meta: 'Dados pessoais · Escolha do plano',
  },
  {
    n: '2',
    t: 'Análise do perfil',
    d: 'Conferimos CNH com EAR, conta ativa em aplicativo de transporte e verificação de antecedentes para manter a frota segura.',
    meta: 'CNH com EAR · Conta Uber/99/InDrive · Antecedentes',
  },
  {
    n: '3',
    t: 'Aprovação e contrato',
    d: 'Aprovado, você assina o contrato digitalmente e acerta a caução de garantia com regras claras e sem letra miúda.',
    meta: 'Assinatura digital · Caução de garantia',
  },
  {
    n: '4',
    t: 'Retirada do Leapmotor B03X',
    d: 'Fazemos a vistoria do carro junto com você, passamos um treino rápido de recarga e você já sai rodando.',
    meta: 'Vistoria completa · Treino de recarga',
  },
  {
    n: '5',
    t: 'Rodando com suporte',
    d: 'Você foca em faturar no aplicativo enquanto manutenção, revisões, seguro e assistência 24h ficam por nossa conta.',
    meta: 'Assistência 24h · Manutenção inclusa',
  },
];

const DriverPhases = () => (
  <section id="como" className="py-20 sm:py-24">
    <div className="pc-shell">
      <ScrollReveal>
        <h2 className="text-3xl sm:text-4xl font-bold text-white">Da inscrição ao volante, em 5 fases</h2>
        <p className="text-[#94A3B8] text-[15.5px] mt-3 max-w-[56ch]">
          O processo de seleção do motorista é simples, mas tem critérios pensados para proteger você e a frota.
        </p>
      </ScrollReveal>

      <div className="rv-phases-grid mt-10">
        {phases.map((p, i) => (
          <ScrollReveal key={p.n} delayMs={i * 70}>
            <div className="flex gap-4 py-6 border-b border-[#94B8FF]/12">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#2389FF]/24 to-[#00D4FF]/10 border border-[#38BDF8]/35 flex items-center justify-center text-lg font-bold text-[#38BDF8] shrink-0 rv-tabular">
                {p.n}
              </div>
              <div>
                <h3 className="text-[18px] font-bold text-white">{p.t}</h3>
                <p className="text-[#B8C9E0] text-[14px] leading-relaxed mt-1.5">{p.d}</p>
                <p className="text-[12px] font-medium text-[#7DD3FC] mt-2.5">{p.meta}</p>
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>
    </div>
  </section>
);

export default DriverPhases;
