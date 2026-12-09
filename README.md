# regiskeller1.github.io

Portfólio do Regis Keller, Tech Lead de chatbots e IA conversacional.

HTML, CSS e JavaScript puro, sem build. Para ver localmente:

```
python -m http.server 8080
```

e abrir `http://localhost:8080`.

## O que tem

- **Ping**, o roteador assistente que acompanha a rolagem e conversa (`js/robo.js`, `js/bit-chat.js`).
- **Como um bot aprende a entender**: a história do NLP clássico à classificação com poucos exemplos, em cenas fixas na tela (`js/narrativa.js`).
- **Lab** com três demos de um provedor fictício, a Fibra Ipê:
  - bot de atendimento com o log mostrando como um NLP clássico e um classificador com contexto leriam a mesma frase (`js/chat.js`). As duas leituras são regras que imitam o comportamento medido, não um modelo de verdade;
  - troca de vencimento com WhatsApp Flow (`js/flow.js`);
  - o agente que documenta alterações do builder, projeto vencedor do Mund IA (`js/agente-doc.js`).
- **Cases** sem dados de clientes.

Nenhuma demo envia dados para fora do navegador.
