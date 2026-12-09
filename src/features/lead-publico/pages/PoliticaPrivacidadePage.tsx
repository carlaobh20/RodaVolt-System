import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import rodavoltLogo from '../assets/rodavolt-logo-preto.svg';
import { empresa, linkWhatsApp, whatsappFormatado } from '@/config/empresa';

const ULTIMA_ATUALIZACAO = '08/12/2026';

// Página estática, pública, vinculada ao checkbox de consentimento do funil público
// (CadastroLeadPage). A recomendação de revisão jurídica da LGPD antes de operar em escala
// permanece válida — este texto declara com transparência o que é efetivamente coletado.
export function PoliticaPrivacidadePage() {
  const waLink = linkWhatsApp('Olá! Gostaria de falar sobre privacidade e dados pessoais (LGPD).');
  const waTexto = whatsappFormatado();

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-neutral-200 px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <img src={rodavoltLogo} alt="RodaVolt" className="h-6 w-auto sm:h-7" />
          <Link to="/quero-alugar" className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-800">
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar ao cadastro
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-14">
        <h1 className="text-2xl font-black text-neutral-900 sm:text-3xl">Política de Privacidade</h1>
        <p className="mt-2 text-sm text-neutral-500">Última atualização: {ULTIMA_ATUALIZACAO}</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-neutral-700">
          <p>
            Esta página explica, de forma direta, como a{' '}
            <strong>{empresa.razaoSocial || empresa.nomeFantasia}</strong>
            {empresa.cnpj ? ` (CNPJ ${empresa.cnpj})` : ''} trata os dados pessoais enviados no cadastro de motorista
            (&ldquo;Quero alugar&rdquo;) e no Portal do Motorista.
          </p>

          <section>
            <h2 className="text-base font-semibold text-neutral-900">1. O que coletamos</h2>
            <p className="mt-2">
              Dados de identificação (nome, CPF, RG, data de nascimento), contato (e-mail, telefone), endereço, dados
              da CNH (incluindo atividade remunerada — EAR), informações declaradas sobre sua operação em aplicativos
              de transporte (tempo de experiência, faixa de faturamento e perfil de recarga), referências pessoais,
              contato de emergência e os documentos anexados (CNH e comprovante de residência). Durante a etapa de
              análise, também podemos consultar certidões públicas de antecedentes para segurança da frota.
            </p>
            <p className="mt-2">
              Para motoristas com contrato ativo que utilizam o Portal do Motorista, o aplicativo pode registrar, apenas
              mediante permissão expressa do navegador, a localização operacional enquanto o app estiver aberto, além
              dos lançamentos pessoais que o próprio motorista decidir cadastrar.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-neutral-900">2. Para que usamos e base legal</h2>
            <p className="mt-2">
              Utilizamos seus dados exclusivamente para procedimentos preliminares e execução do contrato de locação de
              veículos, análise de risco e proteção ao crédito, cumprimento de obrigações legais e comunicação sobre o
              andamento do seu cadastro (art. 7º da Lei nº 13.709/2018 — LGPD). Não vendemos nem compartilhamos seus
              dados com terceiros para fins publicitários.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-neutral-900">3. Armazenamento e operadores</h2>
            <p className="mt-2">
              Os dados e documentos anexados são armazenados em infraestrutura em nuvem com controle de acesso restrito
              (Supabase / PostgreSQL e armazenamento criptografado de arquivos), acessíveis apenas à equipe autorizada
              da {empresa.nomeFantasia}.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-neutral-900">4. Por quanto tempo guardamos</h2>
            <p className="mt-2">
              Mantemos os dados enquanto seu cadastro estiver em análise, durante a vigência do contrato de locação e
              pelo prazo exigido por obrigações legais, fiscais ou regulatórias. Caso o cadastro não seja aprovado, você
              pode solicitar a exclusão dos seus dados a qualquer momento.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-neutral-900">5. Seus direitos e canal de contato</h2>
            <p className="mt-2">
              Nos termos da LGPD, você pode solicitar confirmação de tratamento, acesso, correção ou eliminação de
              dados pessoais (respeitadas obrigações contratuais e legais).
            </p>
            <div className="mt-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-neutral-700">
              <p className="font-semibold text-neutral-900">
                Controlador: {empresa.razaoSocial || empresa.nomeFantasia}
              </p>
              {empresa.cnpj && <p className="mt-1">CNPJ: {empresa.cnpj}</p>}
              <p className="mt-1">Sede: {empresa.endereco || empresa.cidade}</p>
              {empresa.email && (
                <p className="mt-1">
                  E-mail (LGPD / Encarregado):{' '}
                  <a href={`mailto:${empresa.email}`} className="font-medium text-brand-600 hover:underline">
                    {empresa.email}
                  </a>
                </p>
              )}
              {waLink && waTexto && (
                <p className="mt-1">
                  WhatsApp:{' '}
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-brand-600 hover:underline"
                  >
                    {waTexto}
                  </a>
                </p>
              )}
              {!empresa.email && !waLink && (
                <p className="mt-1 text-neutral-500">
                  Canal direto em atualização — caso já seja motorista ativo, utilize também a aba Suporte do Portal do
                  Motorista.
                </p>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
