/**
 * TweeterHelena - Lógica de Navegación y Vistas (SPA)
 */

const MAX_CHARS = 280;

// 1. Identidad: Generar o recuperar el device_id
function getDeviceId() {
    let id = localStorage.getItem('tweeter_device_id');
    if (!id) {
        id = 'user_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('tweeter_device_id', id);
    }
    return id;
}

const DEVICE_ID = getDeviceId();

// 2. Enrutador
window.addEventListener('hashchange', router);
window.addEventListener('DOMContentLoaded', router);

function router() {
    const hash = window.location.hash || '#';
    const container = document.getElementById('view-container');

    // Limpiar contenedor antes de renderizar (dispara la animación CSS fadeIn)
    container.innerHTML = '';

    if (hash === '#new') {
        renderNewPostForm(container);
    } else {
        renderFeed(container);
    }
}

// 3. Vista del Feed (El Muro)
async function renderFeed(container) {
    container.innerHTML = `<div id="feed-list"><div class="loading-spinner">Cargando el muro...</div></div>`;
    const feedList = document.getElementById('feed-list');

    try {
        // Traer posts y sus likes
        const { data: posts, error: postsError } = await supabaseClient
            .from('posts')
            .select('*, likes(count)')
            .order('created_at', { ascending: false });

        if (postsError) throw postsError;

        if (posts.length === 0) {
            feedList.innerHTML = `<div style="text-align: center; padding: 40px;"><p style="color: var(--text-muted)">Aún no hay mensajes. ¡Sé el primero!</p><a href="#new" class="submit-btn" style="display: inline-block; margin-top: 15px; text-decoration: none;">Crear post</a></div>`;
            return;
        }

        // Obtener mis likes para marcarlos en rojo
        const { data: myLikes } = await supabaseClient
            .from('likes')
            .select('post_id')
            .eq('device_id', DEVICE_ID);

        const likedPostIds = (myLikes || []).map(l => l.post_id);

        feedList.innerHTML = '';
        posts.forEach(post => {
            const likeCount = post.likes[0]?.count || 0;
            const isLiked = likedPostIds.includes(post.id);

            const card = document.createElement('div');
            card.className = 'card post-card';
            card.innerHTML = `
                <div class="post-header">
                    <span class="post-author">${post.author_id.substring(0, 8)}...</span>
                    <span class="post-date">${timeAgo(post.created_at)}</span>
                </div>
                <div class="post-content">${post.content}</div>
                <div class="post-footer">
                    <button class="action-btn btn-like ${isLiked ? 'active' : ''}" onclick="toggleLike('${post.id}')">
                        ${isLiked ? '❤️' : '🤍'} ${likeCount}
                    </button>
                    ${post.author_id === DEVICE_ID ? `<button class="action-btn btn-delete" onclick="deletePost('${post.id}')">🗑️ Borrar</button>` : ''}
                </div>
            `;
            feedList.appendChild(card);
        });

    } catch (error) {
        console.error("Error cargando feed:", error);
        feedList.innerHTML = `<p style="color:var(--error); text-align:center">Error al cargar el muro.</p>`;
    }
}

// 4. Interacciones Sociales (Likes y Borrado)
async function toggleLike(postId) {
    try {
        // Intentar insertar el like
        const { error: insertError } = await supabaseClient
            .from('likes')
            .insert([{ post_id: postId, device_id: DEVICE_ID }]);

        if (insertError) {
            // Si ya existe (Unique constraint), lo quitamos (unlike)
            if (insertError.code === '23505') {
                await supabaseClient.from('likes').delete().eq('post_id', postId).eq('device_id', DEVICE_ID);
            } else { throw insertError; }
        }

        // Refrescar solo esta vista (router volverá a llamar a renderFeed)
        router();
    } catch (err) { console.error(err); }
}

async function deletePost(postId) {
    if (!confirm("¿Seguro que quieres borrar este mensaje?")) return;

    try {
        const { error } = await supabaseClient
            .from('posts')
            .delete()
            .eq('id', postId)
            .eq('author_id', DEVICE_ID); // Doble verificación de seguridad

        if (error) throw error;
        router();
    } catch (err) {
        console.error(err);
        alert("No se pudo borrar el post.");
    }
}

// Helper: Formato de tiempo relativo
function timeAgo(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.round((now - date) / 1000);
    const minutes = Math.round(seconds / 60);
    const hours = Math.round(minutes / 60);
    const days = Math.round(hours / 24);

    if (seconds < 60) return "Ahora";
    if (minutes < 60) return `${minutes}m`;
    if (hours < 24) return `${hours}h`;
    return `${days}d`;
}

// 4. Vista de Nuevo Post
function renderNewPostForm(container) {
    container.innerHTML = `
        <div class="card">
            <div class="new-post-form">
                <textarea id="post-content" placeholder="¿Qué está pasando?" maxlength="${MAX_CHARS}"></textarea>
                <div class="form-footer">
                    <span id="char-count" class="char-counter">0 / ${MAX_CHARS}</span>
                    <button id="btn-publish" class="submit-btn" disabled>Publicar</button>
                </div>
            </div>
        </div>
        <div style="text-align: center">
            <a href="#" style="color: var(--text-muted); text-decoration: none; font-size: 0.9rem">← Volver al feed</a>
        </div>
    `;

    const textarea = document.getElementById('post-content');
    const charCount = document.getElementById('char-count');
    const btnPublish = document.getElementById('btn-publish');

    textarea.focus();

    textarea.addEventListener('input', () => {
        const length = textarea.value.trim().length;
        charCount.innerText = `${length} / ${MAX_CHARS}`;

        btnPublish.disabled = length === 0 || length > MAX_CHARS;

        if (length >= MAX_CHARS) {
            charCount.classList.add('limit');
        } else {
            charCount.classList.remove('limit');
        }
    });

    btnPublish.addEventListener('click', () => {
        handlePublish(textarea.value);
    });
}

// 5. Lógica de Publicación Real
async function handlePublish(content) {
    const btn = document.getElementById('btn-publish');
    const originalText = btn.innerText;

    try {
        btn.disabled = true;
        btn.innerText = "Publicando...";

        const { data, error } = await supabaseClient
            .from('posts')
            .insert([
                {
                    content: content,
                    author_id: DEVICE_ID
                }
            ]);

        if (error) throw error;

        // Éxito: Volver al feed
        window.location.hash = '#';

    } catch (error) {
        console.error("Error al publicar:", error);
        alert("¡Ups! No pudimos guardar tu post. Revisa tu conexión.");
        btn.disabled = false;
        btn.innerText = originalText;
    }
}
