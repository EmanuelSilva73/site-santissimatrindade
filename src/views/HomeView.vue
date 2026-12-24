<script setup>
import HeroCarousel from '../components/HeroCarousel.vue'
import NewsSection from '../components/NewsSection.vue'
import DizimoSection from '../components/DizimoSection.vue'
import MassesSection from '../components/MassesSection.vue'
import SacramentsSection from '../components/SacramentsSection.vue'
import CelebrationsSection from '../components/CelebrationsSection.vue'
import HistorySection from '../components/HistorySection.vue'
import ContactSection from '../components/ContactSection.vue'
import { mostrar } from '../data/site'
</script>

<template>
  <HeroCarousel />
  <NewsSection v-if="mostrar.noticias" />
  <DizimoSection v-if="mostrar.dizimo" />
  <MassesSection v-if="mostrar.horarios" />
  <SacramentsSection v-if="mostrar.sacramentos" />
  <CelebrationsSection v-if="mostrar.celebracoes" />
  <HistorySection v-if="mostrar.historia" />
  <ContactSection v-if="mostrar.contato || mostrar.pedido" />
</template>
