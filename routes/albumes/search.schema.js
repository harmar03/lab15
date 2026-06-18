import { z } from 'zod'

const schema = z.object({
  text: z.string().trim().min(3, 'El texto de busqueda debe tener al menos 3 caracteres')
})

export default schema
