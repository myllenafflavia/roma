// Código Velo da página (modo Dev do Wix). Ajuste os ids dos componentes.
// Cada bloco HTML (topo, faixa, workshop, ebook, transparencia, projetos) é um componente HTML do Wix.
// Os formulários do workshop e do e-book são nativos: dê a eles os ids #formWorkshop e #formEbook.
import wixLocation from 'wix-location';

const BLOCOS = ['#htmlTopo', '#htmlFaixa', '#htmlWorkshop', '#htmlEbook', '#htmlTransparencia', '#htmlProjetos'];

$w.onReady(function () {
  BLOCOS.forEach((id) => {
    const el = $w(id);
    if (!el.onMessage) return;
    el.onMessage((event) => {
      const m = event.data || {};
      // altura do bloco: o HTML avisa quando muda (fotos carregando, quebra de linha no celular)
      if (m.tipo === 'altura' && m.valor) el.height = m.valor;
      // botões do HTML: '#formWorkshop' rola até o formulário; outro valor abre a página
      if (m.tipo === 'ir' && m.rota) {
        if (String(m.rota).startsWith('#')) $w(m.rota).scrollTo();
        else wixLocation.to(m.rota);
      }
    });
  });
});
