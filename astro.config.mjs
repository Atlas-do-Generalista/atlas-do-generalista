
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import mermaid from 'astro-mermaid';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://atlas-do-generalista.github.io',
  base: '/atlas-do-generalista',

  integrations: [
    mermaid({
      autoTheme: true,
    }),

    starlight({
      title: 'Atlas do Generalista: Manual Aberto de Medicina para o Generalista',
      locales: {
        root: { label: 'Português (Brasil)', lang: 'pt-BR' },
      },
      customCss: ['./src/assets/custom.css'],

      components: {
        PageTitle: './src/components/CustomTitle.astro',
      },

      head: [
        {
          tag: 'meta',
          attrs: {
            name: 'citation_publisher',
            content: 'Atlas do Generalista: Manual Aberto de Medicina',
          },
        },
        {
          tag: 'meta',
          attrs: {
            name: 'citation_language',
            content: 'pt-BR',
          },
        },
        {
          // Tabelas largas viram regiões roláveis; torná-las focáveis permite
          // rolagem por teclado (axe: scrollable-region-focusable).
          tag: 'script',
          content: `document.addEventListener('DOMContentLoaded', () => {
  const syncTable = (table) => {
    if (table.scrollWidth > table.clientWidth) table.setAttribute('tabindex', '0');
    else table.removeAttribute('tabindex');
  };
  const observer = new ResizeObserver((entries) => entries.forEach((entry) => syncTable(entry.target)));
  for (const region of document.querySelectorAll('table, pre.mermaid')) {
    syncTable(region);
    observer.observe(region);
  }
  // Checkboxes de listas de tarefas (gerados pelo Mermaid) são desabilitados e
  // precisam de nome acessível derivado do texto do item.
  for (const input of document.querySelectorAll('.task-list-item input[type="checkbox"]')) {
    if (!input.getAttribute('aria-label')) {
      input.setAttribute('aria-label', input.closest('li')?.textContent?.trim() || 'Item de lista de tarefas');
    }
  }
});`,
        },
      ],

      sidebar: [
        {
          label: 'Livro I: Raciocínio Clínico e Tomada de Decisão',
          items: [{ autogenerate: { directory: 'livro1' } }],
        },
        {
          label: 'Livro II: Procedimentos Médicos, Habilidades Invasivas & Trauma',
          items: [{ autogenerate: { directory: 'livro2' } }],
        },
        {
          label: 'Livro III: Oncologia Prática, Emergências Oncológicas & Paliativismo',
          items: [{ autogenerate: { directory: 'livro3' } }],
        },
        {
          label: 'Livro IV: Pediatria e Emergências Pediátricas para o Generalista',
          items: [{ autogenerate: { directory: 'livro4' } }],
        },
        {
          label: 'Livro V: Ginecologia, Obstetrícia & Urgências Gineco-Obstétricas',
          items: [{ autogenerate: { directory: 'livro5' } }],
        },
        {
          label: 'Livro VI: Toxicologia Clínica e Envenenamentos',
          items: [{ autogenerate: { directory: 'livro6' } }],
        },
        {
          label: 'Livro VII: Medicina Legal, Atestados, Documentação & Deontologia',
          items: [{ autogenerate: { directory: 'livro7' } }],
        },
        {
          label: 'Livro VIII: Gestão do Plantão, Carreira, Prescrição & Ferramentas de Suporte',
          items: [{ autogenerate: { directory: 'livro8' } }],
        },
        {
          label: 'Motor de Decisão Clínica',
          link: '/calculadora/',
        },
      ],
    }),

    sitemap(),
  ],
});

