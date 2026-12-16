import ScrollReveal from './ScrollReveal';

const phases = [
  {
    n: '1',
    t: 'Entrada na fila online',
    d: 'Você escolhe a fila (B03X 0 km ou AION UT), indica aluguel ou Assinatura 36m e envia seus documentos guiado pelo Zé Volt.',
    meta: 'Fila prioritária · Escolha do plano',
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
    t: 'Retirada do seu elétrico',
    d: 'Fazemos a vistoria do carro junto com você, passamos um treino rápido de recarga e você já sai rodando.',
    meta: 'Vistoria completa · Treino de recarga',
  },
  {
    n: '5',
    t: 'Rodando com suporte',
    d: 'Você foca em faturar nos apps com assistência e gestão transparente: 100% inclusa no aluguel tradicional ou dividida 50/50 na Assinatura 36 meses.',
    meta: 'Assistência 24h · Regras claras',
  },
];

const DriverPhases = () => (
  <section id="como" className="py-12 sm:py-20 lg:py-24">
    <div className="pc-shell">
      <ScrollReveal>
        <h2 className="text-[26px] sm:text-4xl font-bold text-white">Da inscrição ao volante, em 5 fases</h2>
        <p className="text-[#94A3B8] text-[14px] sm:text-[15.5px] mt-2 sm:mt-3 max-w-[56ch]">
          Processo simples e transparente para proteger você e a frota.
        </p>
      </ScrollReveal>

      <div className="rv-phases-grid mt-6 sm:mt-10">
        {phases.map((p, i) => (
          <ScrollReveal key={p.n} delayMs={i * 70}>
            <div className="flex gap-3.5 sm:gap-4 py-4 sm:py-6 border-b border-[#94B8FF]/12">
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-[#2389FF]/24 to-[#00D4FF]/10 border border-[#38BDF8]/35 flex items-center justify-center text-base sm:text-lg font-bold text-[#38BDF8] shrink-0 rv-tabular">
                {p.n}
              </div>
              <div>
                <h3 className="text-[16px] sm:text-[18px] font-bold text-white">{p.t}</h3>
                <p className="text-[#B8C9E0] text-[13.5px] sm:text-[14px] leading-relaxed mt-1 sm:mt-1.5">{p.d}</p>
                <p className="hidden sm:block text-[12px] font-medium text-[#7DD3FC] mt-2.5">{p.meta}</p>
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>
    </div>
  </section>
);

export default DriverPhases;
