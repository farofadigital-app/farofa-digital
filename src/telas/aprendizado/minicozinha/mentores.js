// Falas e humores dos mentores da Minicozinha. Compartilhado entre a versao
// 2D e a 3D para que a personalidade e os avisos continuem identicos.

export const MENTORES = {
  ana: {
    nome: 'Chef Ana',
    emoji: '👩‍🍳',
    humores: { padrao: '👩‍🍳', foco: '🧐', animada: '🤩', alerta: '🤔', orgulhosa: '🥰' },
    falas: {
      inicio: [
        'Relaxa os ombros e vem comigo: mise en place organizado é meio caminho andado!',
        'Bancada limpa e ingredientes separados: arraste tudo pro caldeirão com capricho.'
      ],
      arrasteCerto: [
        'Perfeito! Esse ingrediente entra na hora certa com todo o carinho.',
        'Muito bem, meu querido! Organização impecável na bancada.',
        'Já sinto aquele cheirinho gostoso tomando conta da nossa cozinha.'
      ],
      arrasteErro: [
        'Calma, meu querido! Esse intruso não vai nessa receita. Lê a lista com atenção.',
        'Sem pressa: olha a bancada direitinho e pega o ingrediente certo.',
        'Respira fundo. Na cozinha da Ana o capricho começa na escolha certa.'
      ],
      corteCerto: [
        'Corte lindo e uniforme! Dedos em garra protegidos e lâmina afiada.',
        'Muito bem! Pedaços regulares cozinham todos no mesmo tempo.',
        'Técnica e delicadeza pura! Dá gosto de ver você trabalhar.'
      ],
      corteRitmo: [
        'Mantém o ritmo suave! Deixa o peso da lâmina fazer o trabalho.',
        'Fatias perfeitas! A apresentação do prato vai brilhar.'
      ],
      mexerCerto: [
        'Isso, movimento circular constante para o calor abraçar a panela toda.',
        'Raspando o fundo com suavidade sem machucar o refogado. Que beleza!',
        'Ritmo maravilhoso! Já tá emulsionando no ponto certo.'
      ],
      mexerParou: [
        'Atenção aos ombros! Não para de mexer, senão o fundo gruda e queima.',
        'Fogo aceso pede colher em movimento! Continua mexendo com amor.'
      ],
      pontoOuro: [
        'PONTO DE OURO! Temperatura milimetricamente perfeita de chef!',
        'Incrível! Selagem impecável no calor exato, sem perder suco.'
      ],
      pontoBom: [
        'No ponto certo! Agora sim o preparo vai apurar divinamente.',
        'Temperatura perfeita! Vamos dar o próximo passo.'
      ],
      pontoErro: [
        'Passou um pouquinho da temperatura ideal. Observa o calor com calma.',
        'O fogo desregulou! Respira e tenta parar dentro da faixa verde.'
      ],
      comboAlto: [
        'Que sequência espetacular! Você tem mão de chef de alta gastronomia!',
        'Uau! Cozinha em perfeita harmonia, orgulho da Chef Ana!'
      ],
      fim3Estrelas: 'Prato magistral! Sabor, apresentação, técnica e três estrelas merecidas!',
      fim2Estrelas: 'Muito bem feito! Com mais um pouquinho de prática você alcança a perfeição.',
      fim1Estrela: 'Prato pronto e servido! Continua praticando os gestos que o aprendizado é lindo.'
    }
  },
  jose: {
    nome: 'Chef José',
    emoji: '👨‍🍳',
    humores: { padrao: '👨‍🍳', foco: '🤠', animada: '🔥', alerta: '🤨', orgulhosa: '💪' },
    falas: {
      inicio: [
        'Aí sim, parceiro! A praça é nossa e a chapa tá quente: arraste os ingredientes!',
        'Agilidade com segurança, compadre! Mise en place montado e caldeirão no fogo!'
      ],
      arrasteCerto: [
        'Show de bola, parceiro! Esse vai direto pro caldeirão ferver!',
        'É isso aí, craque! Tá dominando a bancada igual profissional!',
        'Na gaveta! O caldeirão já tá chiando no capricho!'
      ],
      arrasteErro: [
        'Opa! Esse aí entrou de gaiato no navio, parceiro! Não entra nessa receita!',
        'Esse não, meu consagrado! Vai estragar o tempero da casa.',
        'Segura a empolgação! Escolhe o ingrediente certo e vamo pra cima.'
      ],
      corteCerto: [
        'Corte afiado demais! Passou a faca com moral de chef!',
        'No talento! Pedaços no capricho pra refogar rápido sem atrasar!',
        'Navalha pura! Mandou muito bem no corte!'
      ],
      corteRitmo: [
        'Passa a lâmina com vontade! Desliza e mantém o ritmo!',
        'Ritmo forte, é assim que a praça não atrasa o serviço!'
      ],
      mexerCerto: [
        'Gira essa colher de pau! Faz a mágica acontecer na panela!',
        'No compasso certo! Não deixa grudar nada no fundo, sujou limpou!',
        'Sensacional! O refogado tá chiando do jeito que tem que chiar!'
      ],
      mexerParou: [
        'Acorda o braço, parceiro! Se parar de girar, queima o fundo da panela!',
        'Mexe essa panela, guerreiro! O fogo não espera ninguém!'
      ],
      pontoOuro: [
        'NO PONTO DE OURO! Cravou a temperatura na mosca, brasa viva!',
        'Golaço culinário! Cravou a temperatura no milímetro!'
      ],
      pontoBom: [
        'Tá na chapa! Fogo calibrado, agora é só manter a pegada!',
        'Temperatura de primeira! Segue o jogo na velocidade certa.'
      ],
      pontoErro: [
        'Quase queimou! Segura a mão, parceiro, e mira na marca verde.',
        'Passou do ponto, compadre! De olho aberto no marcador!'
      ],
      comboAlto: [
        'FOGO TOTAL! Combo pegando fogo na cozinha, tá voando baixo!',
        'Cozinha profissional pura aqui! Segura o homem!'
      ],
      fim3Estrelas: 'Prato nota dez, padrão de festa com três estrelas no peito, parceiro!',
      fim2Estrelas: 'Ficou show de bola! Só afinar mais o ponto de fogo e fica nota 100.',
      fim1Estrela: 'Prato na mesa! Valeu a batalha, na próxima a gente busca as 3 estrelas!'
    }
  }
};


export function sorteio(lista) {
  if (!Array.isArray(lista) || lista.length === 0) return '';
  return lista[Math.floor(Math.random() * lista.length)];
}
