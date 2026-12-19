# Diretrizes clínicas prioritárias

> Versões consultadas em 2026-12-19. Onde a última atualização não foi verificada, está
> registrado `n/v`: isso não significa que a diretriz esteja desatualizada. Antes de
> implementar regra clínica, a versão vigente deve ser conferida na fonte.

## 1. Emergência

| Diretriz | Instituição | Data/versão | População | Força/qualidade | Implicação para o Atlas |
|---|---|---|---|---|---|
| PALS 2025 | AHA/AAP | 2025 | crianças e lactentes | consenso de especialistas; graus variáveis | reanimação, ritmos, doses e pós-parada somente após revisão; não copiar algoritmos |
| NG254 — sepse <16 anos | NICE | n/v | menores de 16 anos | recomendações graduadas | reconhecimento, exames e antibiótico; integrar à apresentação “febre/suspeita de infecção” |
| GINA 2026 | GINA | 2026 | asma (adultos e crianças; faixas pediátricas específicas) | recomendações baseadas em evidência | asma aguda e manejo de controle; distinguir faixas etárias |
| NG143 — febre <5 anos | NICE | publicação original 2013; última atualização n/v | <5 anos com doença febril | recomendações graduadas | semáforo de risco já implementado em parte em `assessment.ts` |
| NG9 — bronquiolite | NICE | n/v | lactentes e crianças pequenas | recomendações graduadas | padrão-ouro de suporte; não usar broncodilatador de rotina |
| NG232 — TCE | NICE | n/v | crianças e adultos | recomendações graduadas | indicação de imagem; integrar PECARN quando validado |
| NG224 — infecção urinária | NICE | n/v | menores de 16 anos | recomendações graduadas | coleta de urina, faixas etárias, imagem |
| AAP 2021 — lactente febril 8–60 dias | AAP | 2021 | 8–60 dias | recomendações baseadas em evidência | estratificação por idade e exames; não reduzir a “baixo risco” sem critérios completos |
| AAP 2022 — hiperbilirrubinemia | AAP | 2022 | ≥35 semanas | recomendações baseadas em evidência | limiares por horas e IG; bloqueado até tabelas verificadas e revisão |

## 2. Ambulatório e puericultura

| Diretriz | Instituição | Data/versão | População | Força/qualidade | Implicação |
|---|---|---|---|---|---|
| Caderneta da Criança | Ministério da Saúde | edição vigente n/v | 0–9 anos | documento programático | referência brasileira primária para puericultura, marcos e vacinação |
| Linha de cuidado da puericultura | Ministério da Saúde | n/v | 0–9 anos na APS | documento programático | organização das consultas e vigilância |
| Guia alimentar infantil | Ministério da Saúde | 2019 | <2 anos | documento programático | orientação alimentar; não é calculadora |
| Guia alimentar para 2+ anos | Ministério da Saúde | n/v | 2+ anos | documento programático | orientação familiar |
| Crescimento OMS 2006/2007 | OMS | 2006/2007 | 0–19 anos | padrão estatístico | z-scores implementados |
| Calendário SBP 2026–2027 | SBP | 2026–2027 | crianças e adolescentes | recomendação de sociedade | comparar com o PNI sem fundir |
| PNI | Ministério da Saúde | vigente n/v | todas as idades | programa público | calendário SUS |

## 3. Divergências e decisão documentada

### 3.1. Vacinação PNI × SBP

O PNI define o que está disponível no SUS; a SBP pode recomendar vacinas adicionais disponíveis
na rede privada (ou faixas etárias diferentes). **Decisão:** exibir as duas listas lado a lado,
com uma coluna de disponibilidade (SUS / privada / ambas). Nunca fundir em uma lista única. A
diferença específica de cada vacina depende da versão vigente e deve ser lida da fonte, não
presumida.

### 3.2. Febre

- NICE NG143 usa semáforo por idade e sinais para <5 anos.
- AAP 2021 estratifica lactentes de 8–60 dias por idade e aparência, com exames e seguimento.
- As duas não são equivalentes: NG143 é avaliação de risco em <5 anos; AAP é manejo de
  lactente jovem com febre.

**Decisão:** manter a avaliação NICE existente e criar uma apresentação específica para
“febre em lactente jovem” que declare qual diretriz está usando em cada faixa. Não aplicar
critério de uma sobre a outra.

### 3.3. Bronquiolite

NICE NG9, AAP (2014) e sociedades brasileiras convergem em suporte, oxigênio quando indicado
e não uso rotineiro de broncodilatadores/corticoide. Divergências existem em limiar de
oxigênio, critérios de internação e uso de solução salina hipertônica. **Decisão:** implementar
somente após revisão da versão brasileira vigente e da diretriz adotada; declarar o limiar
escolhido.

### 3.4. Manutenção de fluidos

- Holliday–Segar (100/50/20 mL/kg/dia) é uma estimativa clássica.
- A regra 4-2-1 (RCH) é uma estimativa horária equivalente.
- AAP e RCH alertam para hiponatremia com soluções hipotônicas e para o risco de superestimação de manutenção em crianças doentes, com recomendação de soluções isotônicas e menor volume quando apropriado.

**Decisão:** o Atlas calcula a estimativa matemática e restringe a aplicação; não prescreve
solução. O teto de 2.400 mL/dia foi mantido por decisão explícita do projeto, com teste
atualizado (60 kg = 2.300 mL/dia; 70 kg = 2.400 mL/dia).

### 3.5. Crescimento

A Caderneta brasileira usa as curvas OMS para crianças e adolescentes, alinhada a OMS 2006/2007.
Para prematuros, Fenton e INTERGROWTH são referências diferentes e não devem ser misturadas com
OMS. **Decisão:** OMS 2006/2007 para idade cronológica; idade corrigida exibida separadamente;
Fenton/INTERGROWTH apenas quando explicitamente selecionados e dentro da faixa publicada.

### 3.6. Bilirrubina

AAP 2022 é a referência internacional mais usada; a SBP e o Ministério da Saúde têm orientações
próprias. **Decisão:** não implementar até verificar as tabelas originais, a faixa por IG e as
recomendações brasileiras, com revisão neonatal independente.

### 3.7. Sepse

NICE NG254, Surviving Sepsis Campaign pediátrica e protocolos brasileiros diferem em tempo de
antibiótico, exames e uso de volume. **Decisão:** apresentar sinais de gravidade e princípios
comuns; qualquer dose ou algoritmo de ressuscitação permanece bloqueado até revisão.

## 4. Regras gerais de adoção

1. Priorizar a recomendação brasileira quando existir e for contextualizada.
2. Não presumir que a internacional é superior.
3. Documentar a divergência, a versão e o motivo da escolha.
4. Aplicar força da recomendação e qualidade da evidência quando disponíveis; quando não, dizer que não estão disponíveis.
5. Toda regra importada nasce `pendente_revisao`.
