# Qual é a Cor?

[Jogar no navegador](https://gmbueno.github.io/qual-e-a-cor/)

Descubra o RGB exato de uma amostra em seis tentativas. Digite um inteiro de 0 a 255 em cada canal. Depois de cada palpite, o verde marca o acerto e o laranja indica uma diferença de até 10 pontos, inclusive. As setas indicam se você precisa aumentar ou diminuir o valor. A cor-alvo fica na metade esquerda da amostra, e o último palpite aparece na metade direita.

O nome em português, a palavra-chave CSS, o RGB e o HEX aparecem ao fim da rodada. A paleta reúne 48 cores nomeadas do CSS. Os nomes em português são traduções ou descrições das palavras-chave padronizadas. [Tabela de referência do MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/named-color).

## Modos

- **Cor do dia** oferece a mesma amostra a todos e muda à meia-noite no horário de Brasília. O navegador guarda o progresso da rodada.
- **Treino** sorteia uma nova amostra ao fim de cada partida.
- **Modo fácil** pode ser ativado em qualquer rodada. Abaixo de cada metade, três faixas e barras mostram visualmente as intensidades de R, G e B.

## Rodar localmente

Sirva a pasta por HTTP com Python 3 e abra [localhost:8000](http://localhost:8000).

```sh
python3 -m http.server 8000
```

O jogo roda inteiramente no navegador e não requer instalação de dependências.
