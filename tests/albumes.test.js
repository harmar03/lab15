import { describe, it, expect } from 'vitest'
import request from 'supertest'
import app from '../app.js'

// Slug que existe en albumes.json (datos sembrados)
const SLUG_OK  = 'thriller'
const SLUG_404 = 'album-que-no-existe-xyz-999'

// Album valido para crear (titulo unico para evitar colisiones entre pruebas)
const ALBUM_NUEVO = {
  titulo:  'Disco de Prueba Unico XYZ',
  artista: 'Artista de Prueba',
  genero:  'Rock',
  anio:    2020,
  sello:   'Sello de Prueba',
  pistas:  8
}
// Slug que genera la API a partir del titulo anterior
const SLUG_NUEVO = 'disco-de-prueba-unico-xyz'

// Album dedicado a la prueba de DELETE (no lo usa ninguna otra prueba)
const ALBUM_PARA_BORRAR = {
  titulo:  'Album Solo Para Borrar ABC',
  artista: 'Artista B',
  genero:  'Jazz',
  anio:    2010,
  sello:   'Sello B',
  pistas:  5
}
const SLUG_BORRAR = 'album-solo-para-borrar-abc'

// ─── GET /albumes ──────────────────────────────────────────────────────────────
describe('GET /albumes', () => {
  it('retorna 200 y un arreglo que contiene el slug sembrado', async () => {
    const res = await request(app).get('/albumes')

    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    expect(res.body.some(a => a.slug === SLUG_OK)).toBe(true)
  })
})

// ─── GET /album/:slug ──────────────────────────────────────────────────────────
describe('GET /album/:slug', () => {
  it('slug existente → 200 y el objeto del album', async () => {
    const res = await request(app).get(`/album/${SLUG_OK}`)

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ slug: SLUG_OK })
  })

  it('slug inexistente → 404 en JSON', async () => {
    const res = await request(app).get(`/album/${SLUG_404}`)

    expect(res.status).toBe(404)
    expect(res.body).toHaveProperty('error')
  })
})

// ─── GET /search/:text ─────────────────────────────────────────────────────────
describe('GET /search/:text', () => {
  it('texto con menos de 3 caracteres → 400 en JSON', async () => {
    const res = await request(app).get('/search/ab')

    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error')
  })
})

// ─── POST /albumes ─────────────────────────────────────────────────────────────
describe('POST /albumes', () => {
  it('cuerpo valido → 201, cabecera Location y objeto creado', async () => {
    const res = await request(app).post('/albumes').send(ALBUM_NUEVO)

    expect(res.status).toBe(201)
    expect(res.headers.location).toBe(`/album/${SLUG_NUEVO}`)
    expect(res.body).toMatchObject({ slug: SLUG_NUEVO, titulo: ALBUM_NUEVO.titulo })
  })

  it('cuerpo invalido (falta titulo) → 400 en JSON', async () => {
    const res = await request(app).post('/albumes').send({
      artista: 'Sin titulo',
      genero:  'Rock',
      anio:    2021,
      sello:   'Sello',
      pistas:  5
    })

    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error')
  })

  it('slug duplicado → 409 en JSON', async () => {
    // El album ya fue creado en la prueba anterior (misma BD en memoria por sesion)
    const res = await request(app).post('/albumes').send(ALBUM_NUEVO)

    expect(res.status).toBe(409)
    expect(res.body).toHaveProperty('error')
  })
})

// ─── PUT /album/:slug ──────────────────────────────────────────────────────────
describe('PUT /album/:slug', () => {
  it('existente y valido → 200 y objeto actualizado', async () => {
    const res = await request(app)
      .put(`/album/${SLUG_OK}`)
      .send({ pistas: 99 })

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ slug: SLUG_OK, pistas: 99 })
  })

  it('inexistente → 404 en JSON', async () => {
    const res = await request(app)
      .put(`/album/${SLUG_404}`)
      .send({ pistas: 5 })

    expect(res.status).toBe(404)
    expect(res.body).toHaveProperty('error')
  })
})

// ─── DELETE /album/:slug ───────────────────────────────────────────────────────
describe('DELETE /album/:slug', () => {
  it('existente → 204 sin cuerpo', async () => {
    // Creamos el album justo antes de borrarlo
    await request(app).post('/albumes').send(ALBUM_PARA_BORRAR)

    const res = await request(app).delete(`/album/${SLUG_BORRAR}`)

    expect(res.status).toBe(204)
    expect(res.text).toBe('')
  })

  it('inexistente → 404 en JSON', async () => {
    const res = await request(app).delete(`/album/${SLUG_404}`)

    expect(res.status).toBe(404)
    expect(res.body).toHaveProperty('error')
  })
})
