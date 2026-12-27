<script setup lang="ts">
import { CHeader, CHeaderNav } from '@coreui/vue/dist/esm/components/header'
</script>

<!-- The bar of buttons at the top of every screen; `start` is its left side. -->
<template>
  <CHeader class="top-bar">
    <slot name="start" />
    <CHeaderNav class="ms-auto">
      <slot />
    </CHeaderNav>
  </CHeader>
</template>

<style scoped>
.top-bar {
  background-color: rgba(0, 0, 0, 0.15) !important;
  border-radius: 0 0 8px 8px;
  border-bottom: none !important;
  padding: 8px 12px;
  margin-bottom: 8px;
  gap: 8px;
  flex-wrap: nowrap !important;
}

.top-bar :deep(.header-nav) {
  align-items: center;
  gap: 8px;
  flex-wrap: nowrap;
  flex-shrink: 0;
}

.top-bar :deep(.btn) {
  font-size: 0.75rem !important;
  padding: 0.2rem 0.5rem !important;
  line-height: 1.4 !important;
  white-space: nowrap;
  flex-shrink: 0;
}

.top-bar :deep(.btn-primary) {
  --cui-btn-bg: var(--ubb-teal);
  --cui-btn-border-color: var(--ubb-teal);
  --cui-btn-hover-bg: var(--ubb-teal-dark);
  --cui-btn-hover-border-color: var(--ubb-teal-dark);
  --cui-btn-active-bg: var(--ubb-teal-dark);
  --cui-btn-active-border-color: var(--ubb-teal-dark);
  --cui-btn-focus-shadow-rgb: 31, 111, 120;
}

.top-bar :deep(.icon) {
  width: 14px !important;
  height: 14px !important;
}
</style>
