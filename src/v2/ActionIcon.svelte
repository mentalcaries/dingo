<script module lang="ts">
  const paths = {
    print: 'M5 1h11l3 3v3H5zM2 9h18l2 2v8h-3v-5H5v5H2zm14 2v1.5h3V11zM7 16h10v7H7z',
    download: 'M10 2h4v8h5l-7 7-7-7h5zM2 15h3v4h14v-4h3v7H5l-3-3z',
    csv: 'M4 1h10v7h6v15H4zm12 0 5 5h-5zM7 11v3h4v-3zm6 0v3h4v-3zm-6 5v3h4v-3zm6 0v3h4v-3z',
    preview: 'M1 12l6-7h10l6 7-6 7H7zm6 0a5 5 0 1 0 10 0 5 5 0 1 0-10 0m2.5 0a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
    mail: 'M2 4h20l-10 8zm0 3 10 8 10-8v13H5l-3-3z',
    reset: 'M3 2l3 3a9 9 0 1 1-3 10h3.5A6 6 0 1 0 8 7l3 3H3z',
    plus: 'M10.5 3h3v7.5H21v3h-7.5V21h-3v-7.5H3v-3h7.5z',
    trash: 'M9 2h6v2h6v3H3V4h6zM5 9h14v13H8l-3-3zm4 2v8h2v-8zm4 0v8h2v-8z',
    'chevron-left': 'M15 3 6 12l9 9 2.5-2.5L11 12l6.5-6.5z',
    'chevron-right': 'M9 3l9 9-9 9-2.5-2.5L13 12 6.5 5.5z',
    'chevron-down': 'M3 9l9 9 9-9-2.5-2.5L12 13 5.5 6.5z',
    close: 'M4 6.5 6.5 4l5.5 5.5L17.5 4 20 6.5 14.5 12l5.5 5.5-2.5 2.5-5.5-5.5L6.5 20 4 17.5 9.5 12z',
    calendar: 'M3 5h3V2h3v3h6V2h3v3h3v17H6l-3-3zm3 5v9h12v-9zm2 2h3v3H8z',
    upload: 'M10 16h4V9h5l-7-7-7 7h5zM2 15h3v4h14v-4h3v7H5l-3-3z',
    copy: 'M2 2h13v3H5v12H2zm6 6h10l4 4v10H8z',
  };
</script>

<script lang="ts">
  let { name, size = 16, class: className }: {
    name: keyof typeof paths;
    size?: number;
    class?: string;
  } = $props();
</script>

<svg class={className} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true">
  <path d={paths[name]} />
</svg>
