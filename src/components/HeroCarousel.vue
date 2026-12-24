<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { heroCarousel } from '../data/site'

// Data de hoje em Teresina: um banner com `ate` sai do ar sozinho depois do evento
const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Fortaleza' })
const slides = heroCarousel.slides.filter((s) => !s.ate || s.ate >= hoje)
const current = ref(0)
const paused = ref(false)
const hovering = ref(false)
let timer = null

const slide = computed(() => slides[current.value])
const shouldRun = computed(() => !paused.value && !hovering.value)

function goTo(index) {
  current.value = (index + slides.length) % slides.length
  restartTimer()
}

function next() {
  goTo(current.value + 1)
}

function prev() {
  goTo(current.value - 1)
}

function togglePause() {
  paused.value = !paused.value
}

function clearTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function restartTimer() {
  clearTimer()
  if (shouldRun.value) {
    timer = setInterval(() => {
      current.value = (current.value + 1) % slides.length
    }, heroCarousel.autoplay_ms)
  }
}

watch(shouldRun, restartTimer)

onMounted(restartTimer)
onUnmounted(clearTimer)

function linkAttrs(btn) {
  if (!btn) return {}
  if (btn.external) {
    return { href: btn.href, target: '_blank', rel: 'noopener noreferrer' }
  }
  return { href: btn.href }
}
</script>

<template>
  <section
    id="inicio"
    class="hero section"
    aria-roledescription="carrossel"
    aria-label="Banners da paróquia"
    @mouseenter="hovering = true"
    @mouseleave="hovering = false"
  >
    <div class="container hero-grid">
      <div class="hero-copy">
        <span class="selo" :class="{ 'selo--solid': slide.id === 1 }">{{ slide.selo }}</span>
        <h1 class="hero-title">{{ slide.titulo }}</h1>
        <p class="hero-text">{{ slide.texto }}</p>

        <div class="hero-actions">
          <v-btn
            class="btn-primary"
            variant="flat"
            size="large"
            v-bind="linkAttrs(slide.botao_principal)"
          >
            {{ slide.botao_principal.label }}
          </v-btn>
          <v-btn
            class="btn-outline"
            variant="outlined"
            size="large"
            v-bind="linkAttrs(slide.botao_secundario)"
          >
            {{ slide.botao_secundario.label }}
          </v-btn>
        </div>

        <div class="hero-controls" role="group" aria-label="Controles do carrossel">
          <button type="button" class="ctrl-btn" aria-label="Banner anterior" @click="prev">
            <v-icon icon="mdi-chevron-left" size="22" />
          </button>
          <button type="button" class="ctrl-btn" aria-label="Próximo banner" @click="next">
            <v-icon icon="mdi-chevron-right" size="22" />
          </button>

          <div class="dots" role="tablist" aria-label="Selecionar banner">
            <button
              v-for="(s, i) in slides"
              :key="s.id"
              type="button"
              class="dot"
              :class="{ 'dot--active': i === current }"
              role="tab"
              :aria-selected="i === current"
              :aria-label="`Banner ${i + 1}: ${s.selo}`"
              @click="goTo(i)"
            />
          </div>

          <button
            type="button"
            class="ctrl-btn"
            :aria-label="paused ? 'Retomar carrossel' : 'Pausar carrossel'"
            @click="togglePause"
          >
            <v-icon :icon="paused ? 'mdi-play' : 'mdi-pause'" size="18" />
          </button>
        </div>
      </div>

      <div class="hero-visual">
        <img v-if="slide.foto.src" class="hero-photo" :src="slide.foto.src" :alt="slide.foto.alt" />
        <div v-else class="hero-photo photo-placeholder" role="img" :aria-label="slide.foto.alt">
          <span>{{ slide.foto.label }}</span>
        </div>

        <aside
          class="hero-card card-surface"
          :class="{ 'hero-card--times': slide.cartao.horarios }"
          :aria-label="slide.cartao.destaque">
          <p class="hero-card__top">
            <span class="hero-card__dot" aria-hidden="true" />
            {{ slide.cartao.linha_cima }}
          </p>
          <h2 class="hero-card__title">{{ slide.cartao.destaque }}</h2>
          <ul v-if="slide.cartao.horarios" class="hero-times">
            <li v-for="h in slide.cartao.horarios" :key="h.nome" class="hero-times__row">
              <span>
                <span class="hero-times__name">{{ h.nome }}</span>
                <span v-if="h.dia" class="hero-times__day">{{ h.dia }}</span>
              </span>
              <span class="hero-times__hours">
                <span v-for="hora in h.horas" :key="hora" class="hero-times__hour">{{ hora }}</span>
              </span>
            </li>
          </ul>
          <p v-if="slide.cartao.complemento" class="hero-card__comp">
            {{ slide.cartao.complemento }}
          </p>
          <p v-if="slide.cartao.rotulo_info" class="hero-card__info">
            {{ slide.cartao.rotulo_info }}
          </p>
          <a
            v-if="slide.cartao.link"
            class="text-link hero-card__link"
            v-bind="linkAttrs(slide.cartao.link)"
          >
            {{ slide.cartao.link.label }}
          </a>
        </aside>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero {
  padding-top: 40px;
  padding-bottom: 96px;
  border-bottom: 1px solid #ebe3d6; /* mantém a divisão nítida com o fundo claro */
  background: var(--parish-cream-soft);
  overflow: hidden;
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: 48px;
  align-items: center;
}

.hero-copy {
  min-width: 0;
}

.hero-title {
  margin: 18px 0 16px;
  font-family: var(--font-display);
  font-size: clamp(2.4rem, 6vw, 4.5rem);
  font-weight: 600;
  line-height: 1.08;
  color: var(--parish-navy);
  white-space: pre-line;
}

.hero-text {
  margin: 0 0 28px;
  max-width: 38ch;
  font-size: 1.2rem;
  line-height: 1.6;
  color: var(--parish-muted);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 32px;
}

.hero-controls {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ctrl-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1.5px solid rgba(27, 42, 74, 0.18);
  background: transparent;
  color: var(--parish-navy);
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.ctrl-btn:hover,
.ctrl-btn:focus-visible {
  border-color: var(--parish-maroon);
  color: var(--parish-maroon);
  outline: none;
}

.dots {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-inline: 6px;
}

.dot {
  width: 8px;
  height: 8px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: #c4b69f;
  cursor: pointer;
  transition: width 0.2s ease, background 0.2s ease, border-radius 0.2s ease;
}

.dot--active {
  width: 28px;
  border-radius: 999px;
  background: var(--parish-maroon);
}

.hero-visual {
  position: relative;
  isolation: isolate;
  min-height: 420px;
}

/* Arcos dourados que repetem a forma da foto e ocupam o vão até o texto */
.hero-visual::before {
  content: '';
  position: absolute;
  z-index: -1;
  top: -190px;
  right: -190px;
  width: 800px;
  height: 900px;
  background: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='800' height='900' viewBox='-100 -100 800 900'><g fill='none' stroke='%23c9a977' stroke-width='1.5'><path d='M56 900V300A244 244 0 0 1 544 300V900' opacity='0.85'/><path d='M22 900V300A278 278 0 0 1 578 300V900' opacity='0.70'/><path d='M-12 900V300A312 312 0 0 1 612 300V900' opacity='0.55'/><path d='M-46 900V300A346 346 0 0 1 646 300V900' opacity='0.40'/><path d='M-80 900V300A380 380 0 0 1 680 300V900' opacity='0.25'/></g></svg>") no-repeat;
  pointer-events: none;
}

.hero-photo {
  width: 100%;
  max-width: 420px;
  margin-left: auto;
  display: block;
  aspect-ratio: 4 / 5;
  object-fit: cover;
  border-radius: 220px 220px 28px 28px;
  box-shadow: 0 18px 40px rgba(27, 42, 74, 0.12);
}

.hero-photo.photo-placeholder {
  display: flex;
}

.hero-card {
  position: absolute;
  left: 0;
  bottom: 24px;
  width: min(100%, 300px);
  padding: 20px 22px;
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(8px);
}

.hero-card__top {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 8px;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--parish-gold);
}

.hero-card__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--parish-maroon);
  flex-shrink: 0;
}

.hero-card__title {
  margin: 0 0 6px;
  font-family: var(--font-display);
  font-size: 1.45rem;
  font-weight: 600;
  color: var(--parish-navy);
  line-height: 1.2;
}

.hero-card__comp,
.hero-card__info {
  margin: 0 0 8px;
  font-size: 0.92rem;
  line-height: 1.45;
  color: var(--parish-muted);
}

.hero-card--times {
  width: min(100%, 380px);
  bottom: -56px; /* deixa o presépio livre */
  background: #fff;
}

.hero-card--times .hero-card__title {
  font-size: 1.75rem;
}

.hero-times {
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}

.hero-times__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-top: 1px solid rgba(27, 42, 74, 0.12);
}

.hero-times__row:last-child {
  padding-bottom: 0;
}

.hero-times__name,
.hero-times__day {
  display: block;
  line-height: 1.3;
}

.hero-times__name {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--parish-navy);
}

.hero-times__day {
  color: var(--parish-muted);
}

.hero-times__hours {
  display: flex;
  flex-shrink: 0;
  gap: 6px;
}

.hero-times__hour {
  padding: 5px 13px;
  border-radius: var(--radius-pill);
  background: var(--parish-maroon);
  color: #fff;
  font-size: 1.3rem;
  font-weight: 700;
  line-height: 1.3;
}

.hero-card__link {
  display: inline-block;
  margin-top: 6px;
  font-size: 0.92rem;
}

@media (max-width: 960px) {
  /* Em uma coluna, os arcos passariam por trás dos botões */
  .hero-visual::before {
    display: none;
  }

  .hero-grid {
    grid-template-columns: 1fr;
    gap: 36px;
  }

  .hero-visual {
    min-height: 0;
    max-width: 420px;
    margin-inline: auto;
    width: 100%;
  }

  .hero-photo {
    margin-inline: auto;
  }

  .hero-card,
  .hero-card--times {
    position: relative;
    left: auto;
    bottom: auto;
    width: 100%;
    margin-top: -48px;
    margin-inline: auto;
  }
}

@media (max-width: 600px) {
  .hero {
    padding-top: 24px;
  }

  .hero-actions {
    flex-direction: column;
  }

  .hero-actions .v-btn {
    width: 100%;
  }
}
</style>
