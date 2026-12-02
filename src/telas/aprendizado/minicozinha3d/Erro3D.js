import React from 'react';

// Se o contexto 3D estourar (driver, memoria, WebGL indisponivel), a tela
// cai para a Minicozinha 2D em vez de quebrar o app.
export default class Erro3D extends React.Component {
  constructor(props) {
    super(props);
    this.state = { falhou: false };
  }

  static getDerivedStateFromError() {
    return { falhou: true };
  }

  componentDidCatch(erro) {
    if (this.props.aoFalhar) this.props.aoFalhar(erro);
  }

  render() {
    if (this.state.falhou) {
      return this.props.fallback || null;
    }
    return this.props.children;
  }
}
