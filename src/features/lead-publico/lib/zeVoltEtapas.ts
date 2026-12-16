import { DOCUMENTOS_OBRIGATORIOS } from '../schemas/leadPublico.schema';

export type ZeVoltPose = 'aceno' | 'apontando' | 'documentos';

export type ZeVoltEtapaGuia = {
  badge: string;
  titulo: string;
  fala: string;
  dica: string;
  pose: ZeVoltPose;
};

export const ZE_VOLT_ETAPAS: Record<number, ZeVoltEtapaGuia> = {
  1: {
    badge: 'Passo 1 de 9 · Fila de espera e apresentação',
    titulo: 'Fala! Eu sou o Zé Volt ⚡ Garanta sua vaga na fila de espera',
    fala: 'O Leapmotor B03X (0 km) chega em breve na nossa frota e o GAC AION UT Elite está indisponível no momento. Escolhe sua fila e se prefere aluguel tradicional ou a Assinatura 36 meses (R$ 1.700/sem, custos 50/50, carro seu no final) e preenche seus dados básicos.',
    dica: 'Confere bem o seu WhatsApp e e-mail: é por eles que a equipe RodaVolt chama você com prioridade assim que liberar o carro.',
    pose: 'aceno',
  },
  2: {
    badge: 'Passo 2 de 9 · Habilitação',
    titulo: 'Agora pega sua CNH pra preencher rapidinho',
    fala: 'Informa o número, a categoria e a data de validade exatamente como estão na sua CNH. Esses dados aceleram a conferência da nossa equipe.',
    dica: 'Já tem EAR (Exerce Atividade Remunerada) na CNH? Marca "Sim" — isso facilita bastante pra rodar nos aplicativos.',
    pose: 'apontando',
  },
  3: {
    badge: 'Passo 3 de 9 · Experiência nos apps',
    titulo: 'Me conta sua rotina nas ruas',
    fala: 'Se você já dirige na Uber, 99 ou inDrive, conta há quanto tempo roda e quantos km faz por semana. E fica tranquilo se estiver começando agora — pode responder com sinceridade.',
    dica: 'Uma estimativa aproximada de km por semana já ajuda muito a gente indicar o plano elétrico que deixa mais lucro no seu bolso.',
    pose: 'aceno',
  },
  4: {
    badge: 'Passo 4 de 9 · Histórico de locações',
    titulo: 'Já alugou carro antes? Conta pra mim',
    fala: 'Aqui a transparência vale ouro. Usamos essa etapa só para entender sua experiência anterior com locadoras — nenhuma resposta isolada elimina seu cadastro.',
    dica: 'Se já alugou e encerrou tudo certinho, isso conta pontos positivos na sua análise!',
    pose: 'aceno',
  },
  5: {
    badge: 'Passo 5 de 9 · Capacidade financeira',
    titulo: 'Vamos garantir que a conta feche com folga pra você',
    fala: 'Essa parte serve pra gente confirmar se o aluguel semanal vai caber tranquilo na sua rotina e deixar sobra de verdade no seu bolso.',
    dica: 'Não precisa ser valor exato no centavo — informe uma média mensal realista do que você costuma faturar.',
    pose: 'apontando',
  },
  6: {
    badge: 'Passo 6 de 9 · Perfil operacional',
    titulo: 'Me conta seu ritmo de trabalho e disponibilidade',
    fala: 'Diz quando pretende começar, seus horários disponíveis e o melhor período para nossa equipe falar com você sobre a fila escolhida e o plano (aluguel ou Assinatura 36 meses).',
    dica: 'Se tiver alguma dúvida específica sobre o B03X 0 km, AION UT ou a divisão 50/50 da Assinatura 36m, pode escrever nas observações abaixo.',
    pose: 'aceno',
  },
  7: {
    badge: 'Passo 7 de 9 · Referências',
    titulo: 'Contatos de confiança pra sua segurança',
    fala: 'Deixe o nome e telefone de uma pessoa de confiança e de um contato de emergência. A gente só aciona em caso de necessidade real ou apoio na rua.',
    dica: 'Use números atualizados de familiares ou amigos próximos que costumam atender rápido.',
    pose: 'apontando',
  },
  8: {
    badge: 'Passo 8 de 9 · Envio de documentos',
    titulo: 'Hora dos documentos — eu te ajudo a mandar certinho!',
    fala: 'Anexe sua CNH e um comprovante de residência recente. Pode ser foto direto do celular ou o PDF oficial da Carteira Digital de Trânsito (CDT).',
    dica: 'Tire a foto num lugar bem iluminado, sem reflexo e sem cortar os cantos — assim nossa análise aprova muito mais rápido!',
    pose: 'documentos',
  },
  9: {
    badge: 'Passo 9 de 9 · Revisão final',
    titulo: 'Último passo! Dá aquela conferida geral',
    fala: 'Revise seus dados e os documentos anexados abaixo. Se quiser ajustar qualquer detalhe, é só clicar em "Editar" no bloco correspondente antes de enviar.',
    dica: 'Assim que você clicar em "Enviar cadastro para análise", nossa equipe já recebe tudo organizado para responder você.',
    pose: 'documentos',
  },
};

export const ZE_VOLT_DICAS_DOCUMENTOS = [
  {
    titulo: 'Luz e foco nítidos',
    desc: 'Evite flash direto e não corte as bordas do documento.',
  },
  {
    titulo: 'CNH frente e verso ou PDF CDT',
    desc: 'Vale foto legível da CNH aberta ou o PDF exportado do app CDT.',
  },
  {
    titulo: 'Comprovante até 3 meses',
    desc: 'Conta de luz, água, internet ou fatura recente com endereço legível.',
  },
] as const;

export function extrairPrimeiroNome(nomeCompleto?: string): string | null {
  if (!nomeCompleto) return null;
  const limpo = nomeCompleto.trim();
  if (limpo.length < 2) return null;
  const primeiro = limpo.split(/\s+/)[0] ?? '';
  if (primeiro.length < 2) return null;
  return primeiro.charAt(0).toUpperCase() + primeiro.slice(1).toLowerCase();
}

export function formatarTamanhoArquivo(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1).replace('.', ',')} MB`;
}

export function obterStatusDocumentosZeVolt(
  docs: Partial<Record<string, File>>,
  aceitouPolitica: boolean,
  primeiroNome: string | null,
) {
  const totalObrigatorios = DOCUMENTOS_OBRIGATORIOS.length;
  const anexadosObrigatorios = DOCUMENTOS_OBRIGATORIOS.filter((d) => Boolean(docs[d.categoria])).length;
  const faltando = DOCUMENTOS_OBRIGATORIOS.filter((d) => !docs[d.categoria]).map((d) => d.categoria);
  const temExtra = Boolean(docs.Outro);
  const tudoPronto = anexadosObrigatorios === totalObrigatorios && aceitouPolitica;
  const prefixoNome = primeiroNome ? `${primeiroNome}, ` : '';

  let falaDinamica: string;
  if (tudoPronto) {
    falaDinamica = `${prefixoNome}mandou bem demais! Todos os documentos obrigatórios e o aceite estão prontos — pode avançar pra revisão final ⚡`;
  } else if (anexadosObrigatorios === totalObrigatorios && !aceitouPolitica) {
    falaDinamica = `${prefixoNome}seus ${totalObrigatorios} documentos obrigatórios já estão anexados! Agora falta só marcar o quadradinho da Política de Privacidade aqui embaixo.`;
  } else if (anexadosObrigatorios > 0) {
    falaDinamica = `${prefixoNome}já recebemos ${anexadosObrigatorios} de ${totalObrigatorios} obrigatórios! Falta só anexar: ${faltando.join(' e ')}.`;
  } else {
    falaDinamica = `${prefixoNome}anexe sua CNH e um comprovante de residência recente. Pode mandar foto direto do celular ou PDF da CNH Digital (CDT) — até 8 MB por arquivo.`;
  }

  return {
    anexadosObrigatorios,
    totalObrigatorios,
    faltando,
    temExtra,
    tudoPronto,
    falaDinamica,
  };
}
