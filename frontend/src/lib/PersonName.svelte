<script lang="ts">
  import type { PersonSummary } from '../../../shared/types.ts'
  import { joinSegments, nameParts } from './format.ts'

  let { person }: { person: PersonSummary } = $props()
  const n = $derived(nameParts(person))
</script>

<!-- Vornamen (Rufname/Spitzname kursiv), Nachname, (geb. …) -->
{#each joinSegments(n.given) as s, i (i)}{#if s.italic}<i>{s.text}</i>{:else}{s.text}{/if}{/each}{#if n.surname}{' '}{n.surname}{/if}{#if n.birth}{' '}<span class="birth">({n.birth})</span>{/if}

<style>
  .birth { font-weight: normal; white-space: nowrap; }
</style>
