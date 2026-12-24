<script setup>
import { pedidoOracaoPage as page, site } from '../data/site'
import PageHeader from '../components/PageHeader.vue'
import PrayerForm from '../components/PrayerForm.vue'

const breadcrumbs = [{ label: 'Início', to: '/' }, { label: page.breadcrumb_label }]
</script>

<template>
  <section class="pedido-page">
    <div class="container">
      <PageHeader
        :title="page.title"
        :excerpt="page.resumo"
        :breadcrumbs="breadcrumbs"
        back-to="/"
        :share-title="`${page.title} | ${site.name}`"
        :hero-icon="page.hero_icon"
        :hero-label="`Ilustração: ${page.title}`"
      />

      <div class="pedido-card card-surface">
        <PrayerForm />
      </div>
    </div>
  </section>
</template>

<style scoped>
.pedido-page {
  background: #ffffff;
  min-height: 60vh;
  padding: 20px 0 64px;
}

.pedido-card {
  max-width: 760px;
  padding: 36px 40px;
}

@media (max-width: 600px) {
  .pedido-card {
    padding: 24px 20px;
  }
}
</style>
