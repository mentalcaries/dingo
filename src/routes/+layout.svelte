<script lang="ts">
  import '@fontsource/dm-sans/400.css';
  import '@fontsource/dm-sans/500.css';
  import '@fontsource/dm-sans/600.css';
  import '@fontsource/dm-sans/700.css';
  import '../styles/app.css';
  import '../styles/print.css';
  import '../styles/v21-shell.css';
  import '../styles/v21-payslips.css';
  import '../styles/v21-views.css';
  import '../styles/v21-web.css';

  let { children } = $props();
</script>

{@render children()}
