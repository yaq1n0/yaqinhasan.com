<template>
  <!-- A terminal window with a prompt and a blinking cursor (the cursor blinks via the .cur class, styled by the parent) -->
  <svg viewBox="0 0 24 20" aria-hidden="true">
    <rect x=".75" y=".75" width="22.5" height="18.5" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.5" />
    <path d="M6 7l3.5 3L6 13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
    <rect class="cur" x="11.5" y="12" width="6" height="1.6" rx=".8" fill="currentColor" />
  </svg>
</template>
