<template>
  <div class="generic-modal-header">
    <div class="generic-modal-icon">
      <v-icon size="25">{{ icon }}</v-icon>
    </div>
    <div class="generic-modal-heading">
      <div class="generic-modal-eyebrow">{{ eyebrow }}</div>
      <div class="generic-modal-title">{{ title }}</div>
    </div>
    <v-chip v-if="badge" size="small" variant="tonal" color="white">{{ badge }}</v-chip>
  </div>
</template>

<script>
export default {
  name: 'GenericModalHeader',
  props: {
    eyebrow: { type: String, default: 'CADASTRO' },
    title: { type: String, required: true },
    icon: { type: String, default: 'mdi-file-document-outline' },
    badge: { type: String, default: '' }
  }
}
</script>

<style>
.generic-dialog-card {
  overflow: hidden;
  border-radius: 16px !important;
}

.generic-modal-header {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 22px 24px;
  color: #fff;
  background: linear-gradient(115deg, var(--primary, #102647), #244a7d);
}

.generic-modal-icon {
  display: grid;
  width: 46px;
  height: 46px;
  flex: 0 0 46px;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.38);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.16);
}

.generic-modal-heading {
  flex: 1;
  min-width: 0;
}

.generic-modal-eyebrow {
  margin-bottom: 3px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
  opacity: 0.82;
}

.generic-modal-title {
  font-size: 20px;
  font-weight: 700;
  line-height: 1.25;
}

.generic-dialog-primary {
  color: #fff !important;
  background: var(--primary, #102647) !important;
}

.generic-dialog-card .v-btn[color="primary"]:not(.v-btn--variant-text):not(.v-btn--variant-tonal) {
  color: #fff !important;
  background: var(--primary, #102647) !important;
}

.generic-dialog-card .actions-row {
  justify-content: flex-end;
}

@media (max-width: 600px) {
  .generic-modal-header {
    gap: 10px;
    padding: 18px;
  }

  .generic-modal-header .v-chip {
    display: none;
  }

  .generic-modal-title {
    font-size: 18px;
  }
}
</style>
