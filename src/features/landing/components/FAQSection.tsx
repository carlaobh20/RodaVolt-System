import { useState } from 'react';
import { Plus, Minus } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

const faqs = [
  {
    q: 'Como funciona a fila de espera do Leapmotor B03X (0 km) e do GAC AION UT Elite?',
    a: 'O Leapmotor B03X será lançado em breve e teremos este carro 0 km na frota RodaVolt. Já o GAC AION UT Elite está locado e indisponível no momento. Ao preencher seu cadastro em "Quero meu carro agora", você já passa pela análise de perfil e garante posição prioritária na fila do modelo escolhido (ou de ambos) assim que liberarmos a unidade.',
  },
  {
    q: 'Como funciona o Plano Assinatura 36 meses (R$ 1.700/semana) onde fico com o carro?',
    a: 'No Plano Assinatura de 36 meses, o valor semanal é de R$ 1.700 e, ao cumprir os 36 meses de contrato, o carro elétrico passa a ser seu. Até o final do contrato, todos os custos operacionais do veículo — seguro, IPVA/licenciamento, revisões, pneus e manutenções — são divididos ao meio (50% RodaVolt e 50% motorista), com total transparência e regras definidas em contrato.',
  },
  {
    q: 'Preciso ter CNH categoria B?',
    a: 'Sim. É necessário possuir CNH categoria B válida e estar apto para atividade remunerada (EAR).',
  },
  {
    q: 'Como funciona a aprovação?',
    a: 'A aprovação é feita 100% online, com análise de documentos, perfil e histórico como motorista de aplicativo.',
  },
  {
    q: 'Como funciona a caução de garantia?',
    a: 'Todo contrato possui caução de garantia devolvida ao final da locação conforme as condições de entrega do veículo. O valor exato é informado junto com o plano escolhido antes da assinatura.',
  },
  {
    q: 'Qual a quilometragem mensal?',
    a: 'A franquia depende do plano contratado. Nossa equipe apresenta todas as condições — incluindo eventual excedente — antes da assinatura.',
  },
  {
    q: 'Posso alugar para trabalhar em outras plataformas?',
    a: 'Sim. Você pode utilizar o veículo para Uber, 99, InDrive e outras plataformas permitidas no contrato.',
  },
];

const FAQSection = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="relative py-12 sm:py-20 lg:py-24">
      <div className="pc-shell">
        <ScrollReveal>
          <div className="text-center mb-10">
            <h2 className="text-3xl sm:text-4xl font-bold text-[#0B1528]">Dúvidas frequentes</h2>
            <p className="text-[15px] text-[#475569] mt-2.5">As respostas que mais recebemos dos motoristas.</p>
          </div>
        </ScrollReveal>

        <div className="max-w-3xl mx-auto space-y-3">
          {faqs.map((faq, i) => {
            const isOpen = openIndex === i;
            return (
              <div
                key={faq.q}
                className={`bg-white border rounded-2xl overflow-hidden transition-[border-color,box-shadow] duration-200 ${
                  isOpen
                    ? 'border-[#2389FF]/45 shadow-[0_12px_30px_-14px_rgba(35,137,255,0.28)]'
                    : 'border-[#D8E4F3] hover:border-[#93C5FD]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : i)}
                  className="w-full p-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <h3 className="text-[15.5px] font-bold text-[#0B1528]">{faq.q}</h3>
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-[background-color,color,transform] duration-200 ${
                      isOpen
                        ? 'bg-[#2389FF] text-white rotate-180'
                        : 'bg-[#E8F2FF] border border-[#C7DFFF] text-[#1D6EE0]'
                    }`}
                  >
                    {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </div>
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-[14.5px] text-[#475569] leading-relaxed border-t border-[#E6EEF8] pt-4">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FAQSection;
