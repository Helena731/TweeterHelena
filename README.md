# TweeterHelena 🚀

Esta es una versión minimalista de Twitter creada con HTML, CSS y JS puro.

## 🛠️ Cómo configurar Supabase

Para que la app funcione, necesitas crear un proyecto en [Supabase](https://supabase.com/).

### 1. Ejecuta este SQL en el SQL Editor de Supabase:

```sql
-- TABLA DE POSTS
create table posts (
  id uuid default gen_random_uuid() primary key,
  content text not null,
  author_id text not null,
  is_featured boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- TABLA DE LIKES
create table likes (
  id uuid default gen_random_uuid() primary key,
  post_id uuid references posts(id) on delete cascade not null,
  device_id text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (post_id, device_id)
);

-- HABILITAR SEGURIDAD (RLS)
alter table posts enable row level security;
alter table likes enable row level security;

-- POLÍTICAS PARA POSTS
create policy "Ver posts públicamente" on posts for select using (true);
create policy "Cualquiera puede crear posts" on posts for insert with check (true);
create policy "Solo el autor puede borrar su post" on posts for delete using (author_id = current_setting('request.jwt.claims', true)::json->>'sub' or true); 
-- Nota: Como no usamos auth real, en la Etapa 3-4 ajustaremos la lógica de borrado.
-- Por ahora habilitamos acceso total para simular:
create policy "Acceso total temporal posts" on posts for all using (true) with check (true);

-- POLÍTICAS PARA LIKES
create policy "Ver likes" on likes for select using (true);
create policy "Insertar likes" on likes for insert with check (true);
```

### 2. Configura las llaves
Copia tu **Project URL** y **Anon Key** desde `Settings > API` y pégalas en el archivo `config.js`.

### 3. Despliegue en Cloudflare Pages
1. Sube este código a un repositorio de GitHub.
2. En Cloudflare Dashboard, ve a **Workers & Pages** > **Create application** > **Pages** > **Connect to Git**.
3. Selecciona tu repositorio.
4. En **Build settings**, no necesitas poner nada (Framework preset: None).
5. Dale a **Save and Deploy**. ¡Listo!