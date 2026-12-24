<script setup>
import { avisos, confissoes, ehHoje, momentosMensais, semanaDaMatriz } from '../data/agenda'
import { comunidades, contact } from '../data/site'

const outrasIgrejas = comunidades.filter((c) => !c.matriz && c.missas.length)
</script>

<template>
  <section id="horarios" class="section masses">
    <div class="container">
      <h2 class="section-title">Horários de Missa</h2>
      <p class="section-lead">Na Igreja Matriz e nas comunidades da paróquia.</p>

      <p
        v-for="aviso in avisos"
        :key="aviso.titulo"
        class="masses-special"
        :class="{ 'masses-special--light': !aviso.forte }"
      >
        <strong>{{ aviso.titulo }}:</strong> {{ aviso.texto }}
      </p>

      <v-row>
        <v-col cols="12" md="4">
          <div class="mass-card card-surface">
            <h3 class="mass-card__title">Na Igreja Matriz</h3>
            <ul class="mass-list">
              <li
                v-for="row in semanaDaMatriz"
                :key="row.dia"
                class="mass-row"
                :class="{ 'mass-row--today': ehHoje(row.dias) }"
              >
                <div class="mass-row__day">
                  <span>{{ row.dia }}</span>
                  <span v-if="ehHoje(row.dias)" class="today-pill">Hoje</span>
                </div>
                <div class="mass-row__times">
                  <span v-if="row.vazio" class="mass-empty">{{ row.vazio }}</span>
                  <span v-for="t in row.horas" :key="t" class="time-pill">{{ t }}</span>
                </div>
              </li>
            </ul>
          </div>
        </v-col>

        <v-col cols="12" md="4">
          <div class="mass-card card-surface">
            <h3 class="mass-card__title">Nas Comunidades</h3>
            <ul class="comm-list">
              <template v-for="c in outrasIgrejas" :key="c.id">
                <li v-for="m in c.missas" :key="m.dia" class="comm-item">
                  <div>
                    <p class="comm-item__name">{{ c.nome }}</p>
                    <p class="comm-item__day">{{ m.dia }}</p>
                  </div>
                  <span class="time-pill time-pill--wide">{{ m.horario }}</span>
                </li>
              </template>
            </ul>
          </div>
        </v-col>

        <v-col cols="12" md="4">
          <div class="mass-card card-surface">
            <template v-if="confissoes.length">
              <h3 class="mass-card__title">Confissões</h3>
              <template v-for="c in confissoes" :key="c.dia + c.igreja">
                <div class="comm-item">
                  <div>
                    <p class="comm-item__name">{{ c.dia }}</p>
                    <p class="comm-item__day">
                      {{ c.naMatriz ? 'Na Igreja Matriz' : `Comunidade ${c.igreja}` }}
                    </p>
                  </div>
                  <span class="time-pill time-pill--wide">{{ c.horas.join(' e ') }}</span>
                </div>
                <p v-if="c.observacao" class="mass-obs">{{ c.observacao }}</p>
              </template>
            </template>

            <template v-for="m in momentosMensais" :key="m.nome">
              <h3 class="mass-card__title mass-card__title--sub">{{ m.nome }}</h3>
              <p class="mass-obs">{{ m.texto }}</p>
            </template>

            <h3 class="mass-card__title mass-card__title--sub">Liturgia do Dia</h3>
            <a
              class="text-link"
              href="https://liturgia.cancaonova.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Ler as leituras de hoje
            </a>
          </div>
        </v-col>
      </v-row>

      <p class="masses-note">
        Em solenidades e festas os horários podem mudar. Na dúvida, ligue para a secretaria:
        <a class="text-link" :href="contact.phone_href">{{ contact.phone }}</a>
      </p>
    </div>
  </section>
</template>

<style scoped>
.masses-special {
  margin: 0 0 24px;
  padding: 14px 20px;
  border-radius: 12px;
  background: var(--parish-maroon);
  color: #fff;
  font-size: 1.05rem;
  line-height: 1.5;
}

.masses-special--light {
  background: var(--parish-cream-deep);
  color: var(--parish-navy);
}

.mass-obs {
  margin: 14px 0 0;
  font-size: 0.95rem;
  line-height: 1.5;
  color: var(--parish-muted);
}

.masses {
  background: var(--parish-cream);
}

.mass-card {
  height: 100%;
  padding: 24px 22px;
}

.mass-card__title {
  margin: 0 0 18px;
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: 600;
  color: var(--parish-navy);
}

.mass-card__title--sub {
  margin-top: 28px;
}

.mass-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.mass-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 8px;
  border-radius: 12px;
}

.mass-row--today {
  background: rgba(176, 138, 85, 0.12);
}

.mass-row__day {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
  color: var(--parish-navy);
}

.mass-row__times {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;
}

.mass-empty {
  font-size: 0.9rem;
  color: var(--parish-muted);
}

.comm-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.comm-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.comm-item__name {
  margin: 0;
  font-weight: 600;
  color: var(--parish-navy);
}

.comm-item__day {
  margin: 2px 0 0;
  font-size: 0.88rem;
  color: var(--parish-muted);
}

.time-pill--wide {
  min-width: auto;
  white-space: nowrap;
}

.masses-note {
  margin: 28px 0 0;
  font-size: 0.92rem;
  line-height: 1.5;
  color: var(--parish-muted);
}
</style>
