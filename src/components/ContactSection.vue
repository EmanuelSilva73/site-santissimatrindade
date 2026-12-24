<script setup>
import { comunidades, contact, mostrar, pedidoOracaoPage, site } from '../data/site'
import PrayerForm from './PrayerForm.vue'

const outrasIgrejas = comunidades.filter((c) => !c.matriz)
</script>

<template>
  <section id="contato" class="section contact">
    <div class="container">
      <v-row>
        <v-col v-if="mostrar.pedido" cols="12" md="6">
          <div class="panel card-surface">
            <h2 class="panel-title">{{ pedidoOracaoPage.title }}</h2>
            <p class="panel-lead">{{ pedidoOracaoPage.resumo }}</p>
            <PrayerForm />
          </div>
        </v-col>

        <v-col v-if="mostrar.contato" cols="12" :md="mostrar.pedido ? 6 : 12">
          <div class="panel card-surface">
            <h2 class="panel-title">{{ contact.title }}</h2>

            <div class="map-placeholder" role="img" aria-label="Localização da Igreja Matriz">
              <span class="map-placeholder__tag">Mapa do Google</span>
              <v-icon icon="mdi-map-marker" size="36" class="map-placeholder__pin" aria-hidden="true" />
              <div class="map-placeholder__bar">
                <div>
                  <p class="map-placeholder__name">{{ site.name }}</p>
                  <p class="map-placeholder__addr">{{ contact.address_lines[0] }}</p>
                </div>
                <a
                  class="text-link"
                  :href="contact.maps_url"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Ver no Google Maps
                </a>
              </div>
            </div>

            <h3 class="contact-sub">{{ contact.matriz_title }}</h3>
            <p class="contact-addr">
              <template v-for="(line, i) in contact.address_lines" :key="i">
                {{ line }}<br v-if="i < contact.address_lines.length - 1">
              </template>
            </p>
            <p class="contact-meta">
              Secretaria:
              <a class="text-link" :href="contact.phone_href">{{ contact.phone }}</a>
            </p>
            <p v-if="contact.instagram" class="contact-meta">
              Instagram:
              <a
                class="text-link"
                :href="contact.instagram_url"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ contact.instagram }}
              </a>
            </p>

            <div class="contact-actions">
              <v-btn
                class="btn-primary"
                variant="flat"
                size="large"
                :href="contact.maps_url"
                target="_blank"
                rel="noopener noreferrer"
              >
                Traçar rota
              </v-btn>
              <v-btn
                class="btn-outline"
                variant="outlined"
                size="large"
                :href="contact.phone_href"
              >
                Ligar para a secretaria
              </v-btn>
              <v-btn
                v-if="contact.whatsapp_url"
                class="btn-outline"
                variant="outlined"
                size="large"
                prepend-icon="mdi-whatsapp"
                :href="contact.whatsapp_url"
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
              </v-btn>
            </div>

            <h3 class="contact-sub contact-sub--gold">Comunidades</h3>
            <ul class="comm-notes">
              <li v-for="c in outrasIgrejas" :key="c.id">
                <RouterLink class="comm-link" :to="`/comunidades#${c.slug}`">
                  <strong>{{ c.nome }}</strong>
                </RouterLink><template v-if="c.resumo_missas">: missa {{ c.resumo_missas }}.</template>
              </li>
            </ul>
          </div>
        </v-col>
      </v-row>
    </div>

  </section>
</template>

<style scoped>
.contact {
  background: var(--parish-cream-soft);
}

.panel {
  height: 100%;
  padding: 28px 24px;
}

.panel-title {
  margin: 0 0 8px;
  font-family: var(--font-display);
  font-size: 1.85rem;
  font-weight: 600;
  color: var(--parish-navy);
}

.panel-lead {
  margin: 0 0 22px;
  color: var(--parish-muted);
  line-height: 1.55;
}

.map-placeholder {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 200px;
  margin-bottom: 20px;
  border-radius: 16px;
  background:
    radial-gradient(circle at 30% 40%, rgba(122, 36, 48, 0.08), transparent 40%),
    linear-gradient(135deg, #efe6d6, #e2d5c0);
  overflow: hidden;
}

.map-placeholder__tag {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--parish-muted);
}

.map-placeholder__pin {
  color: var(--parish-maroon) !important;
}

.map-placeholder__bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  background: rgba(255, 255, 255, 0.95);
  flex-wrap: wrap;
}

.map-placeholder__name {
  margin: 0;
  font-weight: 700;
  font-size: 0.9rem;
  color: var(--parish-navy);
}

.map-placeholder__addr {
  margin: 2px 0 0;
  font-size: 0.82rem;
  color: var(--parish-muted);
}

.contact-sub {
  margin: 8px 0 8px;
  font-size: 1rem;
  font-weight: 700;
  color: var(--parish-navy);
}

.contact-sub--gold {
  margin-top: 22px;
  color: var(--parish-gold);
}

.contact-addr,
.contact-meta {
  margin: 0 0 6px;
  color: var(--parish-muted);
  line-height: 1.5;
}

.contact-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 16px;
}

.comm-notes {
  margin: 0;
  padding-left: 18px;
  color: var(--parish-muted);
  line-height: 1.55;
}

.comm-link {
  color: inherit;
  text-decoration: none;
  transition: color 0.15s ease;
}

.comm-link:hover,
.comm-link:focus-visible {
  color: var(--parish-gold);
  outline: none;
}

.comm-notes strong {
  color: var(--parish-navy);
}

:deep(.v-field) {
  background: var(--parish-cream) !important;
  border-radius: 12px !important;
}

:deep(.v-field__outline) {
  --v-field-border-opacity: 0.35;
}
</style>
