<script module lang="ts">
  import type { SuiteToolId } from './suite/types';

  const paths = {
    overview: 'M2 2h9v12h-9z m0 14h9v6h-9z m11-14h9v6h-9z m0 8h9v6l-6 6h-3z m5 12v-4h4z',
    payslips: 'M4 2h10v7h7v13h-17z m3 10v2h11v-2z m0 4v2h7v-2z m9-14l5 5h-5z',
    nis: 'M0.6 22v-10c0-3.4 2.3-5.6 5.4-5.6q1.3 0 2.3 0.6v-1.4h3.2v16.4h-3.2v-10c0-3.2-4.5-3.2-4.5 0v10z m7.5-19.2a1.8 1.8 0 1 0 3.6 0 1.8 1.8 0 1 0-3.6 0z m4.7 2.8h3.2v10.8c0 3.3 4.6 3.3 4.6 0 0-1.6-1-2.6-2.6-2.6h-0.8v-3.2h0.8c3.3 0 5.7 2.4 5.7 5.8 0 7.6-10.9 7.6-10.9 0z',
    bir: 'M2 2h16l4 4v16h-20z m8.2 2.4v3h-3v3.6h3v3h3.6v-3h3v-3.6h-3v-3z m-5.2 11.2v1.6h14v-1.6z m0 3v1.6h9v-1.6z',
    levies: 'M3 16q0-13 18-14 1 18-13 18l8-11-11 13h-4l3-4z',
    'income-tax': 'M2 15h5v7h-5z m7-5h5v12h-5z m7-4l5-5v21h-5z m-14-3h9l-9 9z',
    company: 'M2 3h9l4 4v15h-13z m3 5v3h3v-3z m5 0v3h3v-3z m-5 6v3h3v-3z m5 0v3h3v-3z m7-5h5v13h-5z',
  } satisfies Record<SuiteToolId | 'company', string>;
</script>

<script lang="ts">
  let {
    name,
    size = 20,
    active = false,
    class: className,
  }: {
    name: keyof typeof paths;
    size?: number;
    active?: boolean;
    class?: string;
  } = $props();
</script>

<svg
  class={className}
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill={active ? '#168443' : 'currentColor'}
  fill-rule="evenodd"
  aria-hidden="true"
  focusable="false"
>
  <path d={paths[name]} />
</svg>
