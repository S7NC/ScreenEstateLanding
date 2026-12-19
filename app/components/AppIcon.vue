<script setup lang="ts">
withDefaults(defineProps<{
  name: 'arrow' | 'download' | 'external' | 'star' | 'github' | 'check' | 'clock' | 'apple' | 'windows' | 'linux' | 'globe'
  size?: number
}>(), { size: 20 })

const paths = {
  globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c4 5 4 13 0 18M12 3c-4 5-4 13 0 18',
  arrow: 'M5 12h14m-5-5 5 5-5 5',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  external: 'M14 4h6v6M20 4 9 15M10 4H4v16h16v-6',
  star: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z',
  check: 'm5 12 4 4L19 6',
  clock: 'M12 8v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
}
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <path v-if="name in paths" :d="paths[name as keyof typeof paths]" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
    <path v-else-if="name === 'github'" fill="currentColor" d="M12 .9a11.1 11.1 0 0 0-3.5 21.63c.55.1.76-.24.76-.54v-2.16c-3.1.68-3.76-1.32-3.76-1.32-.5-1.28-1.24-1.62-1.24-1.62-1.02-.7.08-.69.08-.69 1.12.08 1.71 1.15 1.71 1.15.99 1.7 2.6 1.21 3.24.93.1-.72.39-1.21.7-1.49-2.47-.28-5.06-1.24-5.06-5.49 0-1.21.43-2.2 1.14-2.98-.11-.28-.49-1.42.11-2.96 0 0 .93-.3 3.05 1.14A10.7 10.7 0 0 1 12 6.13c.94 0 1.88.13 2.77.37 2.12-1.44 3.05-1.14 3.05-1.14.6 1.54.22 2.68.11 2.96.71.78 1.14 1.77 1.14 2.98 0 4.27-2.6 5.2-5.08 5.48.4.35.76 1.02.76 2.06v3.15c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
    <path v-else-if="name === 'apple'" fill="currentColor" d="M16.5 12.8c0-2 1.6-3 1.7-3.1-1-1.5-2.5-1.7-3-1.7-1.3-.1-2.5.8-3.1.8-.7 0-1.7-.8-2.8-.8-1.5 0-2.9.9-3.6 2.2-1.5 2.6-.4 6.5 1 8.6.7 1 1.5 2.1 2.6 2.1s1.5-.7 2.8-.7 1.7.7 2.8.7 1.9-1 2.6-2c.8-1.2 1.2-2.4 1.2-2.5-.1 0-2.2-.8-2.2-3.6ZM14.4 6.6c.6-.8 1.1-1.9 1-3-.9 0-2.1.6-2.8 1.4-.6.7-1.1 1.8-1 2.9 1.1.1 2.2-.6 2.8-1.3Z" />
    <path v-else-if="name === 'windows'" fill="currentColor" d="M3 5.5 10.5 4.5V11H3V5.5Zm8.5-1.2L21 3v8h-9.5V4.3ZM3 12h7.5v6.5L3 17.5V12Zm8.5 0H21v8l-9.5-1.3V12Z" />
    <g v-else-if="name === 'linux'" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round">
      <path d="M8.2 9.4C8.2 6 8.6 3 12 3s3.8 3 3.8 6.4c0 1.9 3.2 4.8 2.1 8.1-1 3-10.8 3-11.8 0-1.1-3.3 2.1-6.2 2.1-8.1Z" />
      <path d="m9.5 10 2.5 1.4 2.5-1.4L12 8.8 9.5 10ZM8 17l-3 2 4 2 2-2m5-2 3 2-4 2-2-2" fill="var(--paper, #fafaf7)" />
      <path d="M10.5 7v.5m3-.5v.5" stroke-linecap="round" />
    </g>
  </svg>
</template>
