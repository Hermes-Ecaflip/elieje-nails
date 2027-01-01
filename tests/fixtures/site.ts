// Dados FICTÍCIOS para desenvolvimento e testes. Nunca entram no build de produção.
import type { Site } from '../../src/lib/site'

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const service = (n: number, name: string, description: string, price: number, min: number, deposit: number | null = null): Site['services'][number] =>
  ({ id: id(n), name, description, image_url: null, price_cents: price, duration_min: min, buffer_min: 10, deposit_cents: deposit })

export const site: Site = {
  business: {
    name: 'Elieje Nails', logo_url: null, tagline: null,
    professional_name: 'Elieje',
    about: 'Texto fictício de apresentação. A proprietária escreve aqui, pelo painel, como trabalha, sua formação e os cuidados que tem com cada cliente.',
    portrait_url: null,
    phone_e164: '+5561999999999', instagram: 'exemplo.ficticio',
    address: 'Rua Fictícia, 100, Brasília, DF', map_url: 'https://www.openstreetmap.org/',
    timezone: 'America/Sao_Paulo',
    cancellation_policy: 'Texto fictício. Cancelamentos e remarcações podem ser pedidos com até 24 horas de antecedência.\nO reembolso do sinal segue a política definida pela profissional.',
    max_services: 3,
  },
  booking: null,
  services: [
    service(1, 'Manicure clássica', 'Cutilagem, lixamento e esmaltação tradicional.', 4500, 50),
    service(2, 'Esmaltação em gel', 'Cor com brilho e secagem imediata em cabine.', 8000, 75),
    service(3, 'Alongamento em gel', 'Construção, formato à sua escolha e acabamento natural.', 12000, 150, 3000),
    service(4, 'Manutenção do alongamento', 'Reposição do crescimento e novo acabamento.', 9000, 100, 2000),
    service(5, 'Pedicure', 'Cutilagem, lixamento e esmaltação dos pés.', 5000, 60),
    service(6, 'Blindagem', 'Camada protetora para unhas finas ou quebradiças.', 7000, 70),
  ],
  // Expediente padrão informado pela proprietária: segunda a sábado, das 09h às 19h.
  hours: [1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, opens: '09:00', closes: '19:00' })),
  gallery: [],
}
