// UI strings use the Chinese source text as the key. Chinese returns the key itself;
// every other language looks it up in TABLE as [English, Spanish, Japanese].
export type Lang = 'en' | 'zh' | 'es' | 'ja'

export const LANGUAGES: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'zh', label: '中文' },
  { id: 'es', label: 'Español' },
  { id: 'ja', label: '日本語' }
]

const INDEX: Record<Exclude<Lang, 'zh'>, number> = { en: 0, es: 1, ja: 2 }

type Entry = [en: string, es: string, ja: string]

const TABLE: Record<string, Entry> = {
  头像: ['Avatar', 'Avatar', 'アイコン'],
  '点击上传头像（可选）': [
    'Click to add an avatar (optional)',
    'Clic para añadir avatar (opcional)',
    'クリックしてアイコンを追加（任意）'
  ],
  头像文件无法读取: ['Cannot read the image', 'No se puede leer la imagen', '画像を読み込めません'],
  声音素材: ['Voice sample', 'Muestra de voz', 'ボイス素材'],
  点击选择音频文件: [
    'Click to choose an audio file',
    'Clic para elegir un archivo de audio',
    'クリックして音声ファイルを選択'
  ],
  更换文件: ['Change file', 'Cambiar archivo', 'ファイルを変更'],
  录音要求: ['Recording requirements', 'Requisitos de grabación', '録音の条件'],
  '时长 3~15 秒即可，更长的部分不会被使用': [
    '3-15 s is enough; anything longer is not used',
    'Bastan 3-15 s; lo que exceda no se usa',
    '3〜15 秒で十分です（それ以上は使用されません）'
  ],
  '只有一个人说话，不要多人对话': [
    'One speaker only, no conversations',
    'Una sola persona, sin conversaciones',
    '話者は 1 人のみ（会話は不可）'
  ],
  '环境安静，无背景音乐、噪音和回声': [
    'Quiet room: no music, noise or echo',
    'Sala silenciosa: sin música, ruido ni eco',
    '静かな環境（BGM・雑音・反響なし）'
  ],
  '音量适中，不要爆音或过小': [
    'Moderate volume, no clipping',
    'Volumen moderado, sin saturación',
    '音量は適度に（音割れ・小さすぎ不可）'
  ],
  '自然语速，吐字清晰；不要唱歌或夸张表演': [
    'Natural, clear speech; no singing or exaggeration',
    'Habla natural y clara; sin cantar ni exagerar',
    '自然で明瞭な話し方（歌・誇張は不可）'
  ],
  '格式 WAV / MP3 / M4A / FLAC / OGG / AAC，不超过 5MB': [
    'WAV / MP3 / M4A / FLAC / OGG / AAC, up to 5 MB',
    'WAV / MP3 / M4A / FLAC / OGG / AAC, hasta 5 MB',
    'WAV / MP3 / M4A / FLAC / OGG / AAC、5MB 以下'
  ],
  '请仅使用你本人或已获授权的声音，音频将上传至服务器生成声音模型。': [
    'Only use your own voice or one you have permission to use. The audio is uploaded to our server to build the voice.',
    'Usa solo tu propia voz o una con permiso. El audio se sube al servidor para crear la voz.',
    'ご自身または許可を得た声のみ使用してください。音声はサーバーにアップロードされます。'
  ],
  试听: ['Preview', 'Escuchar', '試聴'],
  '播放中…': ['Playing…', 'Reproduciendo…', '再生中…'],
  音频无法播放: [
    'Cannot decode this audio',
    'No se puede reproducir el audio',
    '音声を再生できません'
  ],
  '音频时长需在 3~30 秒之间': [
    'Audio must be 3-30 s long',
    'El audio debe durar de 3 a 30 s',
    '音声は 3〜30 秒にしてください'
  ],
  移除并重新选择: ['Remove and choose again', 'Quitar y elegir otro', '削除して選び直す'],
  模型管理: ['Models', 'Modelos', 'モデル管理'],
  登录: ['Sign in', 'Iniciar sesión', 'ログイン'],
  '等待浏览器授权…': [
    'Waiting for browser…',
    'Esperando al navegador…',
    'ブラウザの認証を待っています…'
  ],
  请在浏览器中完成登录: [
    'Finish signing in in your browser',
    'Completa el inicio de sesión en el navegador',
    'ブラウザでログインを完了してください'
  ],
  '已登录：{name}': ['Signed in: {name}', 'Sesión iniciada: {name}', 'ログイン済み：{name}'],
  已退出登录: ['Signed out', 'Sesión cerrada', 'ログアウトしました'],
  退出登录: ['Sign out', 'Cerrar sesión', 'ログアウト'],
  请先登录: ['Please sign in first', 'Inicia sesión primero', '先にログインしてください'],
  '登录已过期，请重新登录': [
    'Session expired, please sign in again',
    'Sesión caducada, inicia sesión de nuevo',
    'ログインの有効期限が切れました。再ログインしてください'
  ],
  已取消登录: ['Sign-in cancelled', 'Inicio de sesión cancelado', 'ログインをキャンセルしました'],
  '登录超时，请重试': [
    'Sign-in timed out, please retry',
    'Tiempo agotado, inténtalo de nuevo',
    'タイムアウトしました。再試行してください'
  ],
  '授权已失效，请重新登录': [
    'Authorization expired, please sign in again',
    'Autorización caducada, inicia sesión de nuevo',
    '認証が無効です。再ログインしてください'
  ],
  无法启动本地登录服务: [
    'Could not start the local sign-in server',
    'No se pudo iniciar el servidor local',
    'ローカルサーバーを起動できません'
  ],
  '当前系统不支持安全存储，无法保存登录状态': [
    'Secure storage is unavailable, cannot save the session',
    'El almacenamiento seguro no está disponible',
    '安全なストレージが使えないためログイン状態を保存できません'
  ],
  'MeanVC2 模型': ['MeanVC2 models', 'Modelos MeanVC2', 'MeanVC2 モデル'],
  '说话人编码器用于把参考录音转换成声音文件（.spk）。模型保存在本机，下载后会自动校验。': [
    'The speaker encoder turns a reference recording into a voice file (.spk). Models are stored locally and verified after download.',
    'El codificador de voz convierte una grabación de referencia en un archivo de voz (.spk). Los modelos se guardan en local y se verifican al descargar.',
    '話者エンコーダは参照音声を声ファイル（.spk）に変換します。モデルはローカルに保存され、ダウンロード後に検証されます。'
  ],
  '说话人编码器 · INT8': [
    'Speaker encoder · INT8',
    'Codificador de voz · INT8',
    '話者エンコーダ · INT8'
  ],
  '说话人编码器 · FP32': [
    'Speaker encoder · FP32',
    'Codificador de voz · FP32',
    '話者エンコーダ · FP32'
  ],
  '体积小、速度更快，推荐': [
    'Smaller and faster, recommended',
    'Más pequeño y rápido, recomendado',
    '小さく高速、おすすめ'
  ],
  '精度最高，体积大': [
    'Highest precision, large',
    'Máxima precisión, grande',
    '最高精度、サイズ大'
  ],
  已安装: ['Installed', 'Instalado', 'インストール済み'],
  下载: ['Download', 'Descargar', 'ダウンロード'],
  继续下载: ['Resume download', 'Reanudar descarga', 'ダウンロードを再開'],
  下载完成: ['Download complete', 'Descarga completada', 'ダウンロード完了'],
  '正在校验…': ['Verifying…', 'Verificando…', '検証中…'],
  打开模型文件夹: ['Open models folder', 'Abrir carpeta de modelos', 'モデルフォルダーを開く'],
  模型保存位置: ['Models location', 'Ubicación de modelos', 'モデルの保存場所'],
  更改位置: ['Change location', 'Cambiar ubicación', '場所を変更'],
  恢复默认: ['Reset to default', 'Restablecer', '既定に戻す'],
  跳过: ['Skip', 'Omitir', 'スキップ'],
  试听提示音: ['Play test sound', 'Reproducir sonido de prueba', 'テスト音を再生'],
  '正在播放…': ['Playing…', 'Reproduciendo…', '再生中…'],
  '录音试听（3 秒）': [
    'Record & play back (3 s)',
    'Grabar y reproducir (3 s)',
    '録音して再生（3秒）'
  ],
  '录音中…': ['Recording…', 'Grabando…', '録音中…'],
  '回放中…': ['Playing back…', 'Reproduciendo…', '再生中…'],
  '测试失败，请检查设备': [
    'Test failed, check your device',
    'Prueba fallida, revisa el dispositivo',
    'テストに失敗しました。デバイスを確認してください'
  ],
  戴上耳机: ['Put on headphones', 'Ponte los auriculares', 'ヘッドホンを着ける'],
  设置麦克风: ['Set up your microphone', 'Configura el micrófono', 'マイクを設定'],
  '第 1 步 · 戴上耳机': [
    'Step 1 · Put on headphones',
    'Paso 1 · Ponte los auriculares',
    'ステップ 1 · ヘッドホンを着ける'
  ],
  '第 2 步 · 设置麦克风': [
    'Step 2 · Set up your microphone',
    'Paso 2 · Configura el micrófono',
    'ステップ 2 · マイクを設定'
  ],
  'AI 变声有一点延迟，用音箱外放会被麦克风再次收进去，产生回声。请先戴上耳机。': [
    'AI voice has a short delay. Speakers get picked up by the mic and cause echo, so put on headphones first.',
    'La voz IA tiene un pequeño retardo. Los altavoces los capta el micrófono y causan eco; ponte los auriculares.',
    'AI ボイスには少し遅延があります。スピーカーだとマイクが拾ってエコーになるため、ヘッドホンを着けてください。'
  ],
  '输出（耳机）': ['Output (headphones)', 'Salida (auriculares)', '出力（ヘッドホン）'],
  '已识别为耳机，可以继续。': [
    'Headphones detected. You are good to go.',
    'Auriculares detectados. Puedes continuar.',
    'ヘッドホンを検出しました。続行できます。'
  ],
  '当前输出看起来不是耳机，请在上方选择你的耳机。': [
    'The current output does not look like headphones. Pick yours above.',
    'La salida actual no parece unos auriculares. Elige los tuyos arriba.',
    '現在の出力はヘッドホンではないようです。上で選択してください。'
  ],
  '选择你的麦克风，然后说几句话，看下面的电平是否跳动。': [
    'Pick your microphone, then say a few words and check that the level bar moves.',
    'Elige tu micrófono y di unas palabras; comprueba que la barra de nivel se mueve.',
    'マイクを選び、話してレベルバーが動くか確認してください。'
  ],
  '能听到你的声音，麦克风正常。': [
    'We can hear you. The microphone works.',
    'Te escuchamos. El micrófono funciona.',
    '声を検出しました。マイクは正常です。'
  ],
  '正在聆听…请对着麦克风说话。': [
    'Listening… speak into the microphone.',
    'Escuchando… habla al micrófono.',
    '聞き取り中…マイクに向かって話してください。'
  ],
  上一步: ['Back', 'Atrás', '戻る'],
  下一步: ['Next', 'Siguiente', '次へ'],
  开始使用: ['Get started', 'Empezar', '始める'],
  启动时不再显示: ["Don't show at startup", 'No mostrar al iniciar', '起動時に表示しない'],
  '下载进行中，无法更改路径': [
    'Cannot change the location while downloading',
    'No se puede cambiar durante la descarga',
    'ダウンロード中は変更できません'
  ],
  无法使用该文件夹: [
    'Cannot use this folder',
    'No se puede usar esta carpeta',
    'このフォルダーは使用できません'
  ],
  模型来源: ['Source', 'Origen', '入手元'],
  '许可：CC BY-SA 3.0（源自 Microsoft UniSpeech）。请仅使用你本人或已获授权的声音。': [
    'License: CC BY-SA 3.0 (from Microsoft UniSpeech). Only use your own voice or one you have permission to use.',
    'Licencia: CC BY-SA 3.0 (de Microsoft UniSpeech). Usa solo tu propia voz o una con permiso.',
    'ライセンス：CC BY-SA 3.0（Microsoft UniSpeech 由来）。ご自身または許可を得た声のみ使用してください。'
  ],
  正在下载中: ['Already downloading', 'Ya se está descargando', 'ダウンロード中です'],
  校验文件获取失败: [
    'Could not fetch the checksum file',
    'No se pudo obtener el archivo de verificación',
    'チェックサムを取得できません'
  ],
  校验信息缺失: ['Checksum missing', 'Falta la suma de verificación', 'チェックサムがありません'],
  '下载失败，请重试': [
    'Download failed, please retry',
    'La descarga falló, inténtalo de nuevo',
    'ダウンロードに失敗しました。再試行してください'
  ],
  '文件校验失败，请重新下载': [
    'Checksum mismatch, please download again',
    'Verificación fallida, descarga de nuevo',
    '検証に失敗しました。再ダウンロードしてください'
  ],
  '网络异常，可稍后继续下载': [
    'Network error, you can resume later',
    'Error de red, puedes reanudar más tarde',
    'ネットワークエラー。後で再開できます'
  ],
  未知模型: ['Unknown model', 'Modelo desconocido', '不明なモデル'],
  // navigation & general
  声音: ['Voices', 'Voces', 'ボイス'],
  音效板: ['Soundboard', 'Panel de sonidos', 'サウンドボード'],
  全局与说明: ['Global & help', 'Global y ayuda', 'グローバルとヘルプ'],
  声音快捷键: ['Voice shortcuts', 'Atajos de voz', 'ボイスのショートカット'],
  搜索音效: ['Search sounds', 'Buscar sonidos', 'サウンドを検索'],
  只看已设置: ['Assigned only', 'Solo asignados', '設定済みのみ'],
  清除全部: ['Clear all', 'Borrar todo', 'すべてクリア'],
  没有匹配的音效: [
    'No matching sounds',
    'Sin sonidos coincidentes',
    '一致するサウンドがありません'
  ],
  文件变声: ['File Voice', 'Voz de archivo', 'ファイル変換'],
  快捷键: ['Shortcuts', 'Atajos', 'ショートカット'],
  设置: ['Settings', 'Ajustes', '設定'],
  关于我们: ['About', 'Acerca de', '概要'],
  通知: ['Notifications', 'Notificaciones', 'お知らせ'],
  帮助: ['Help', 'Ayuda', 'ヘルプ'],
  '加入 Discord 社区': ['Join our Discord', 'Únete a Discord', 'Discord コミュニティに参加'],
  '欢迎使用 FineVoice Changer。暂无新消息。': [
    'Welcome to FineVoice Changer. No new messages.',
    'Te damos la bienvenida a FineVoice Changer. No hay mensajes nuevos.',
    'FineVoice Changer へようこそ。新しいお知らせはありません。'
  ],
  搜索声音: ['Search voices', 'Buscar voces', 'ボイスを検索'],
  '搜索声音（Ctrl+F）': [
    'Search voices (Ctrl+F)',
    'Buscar voces (Ctrl+F)',
    'ボイスを検索 (Ctrl+F)'
  ],
  搜索: ['Search', 'Buscar', '検索'],
  保存: ['Save', 'Guardar', '保存'],
  取消: ['Cancel', 'Cancelar', 'キャンセル'],
  删除: ['Delete', 'Eliminar', '削除'],
  关闭: ['Close', 'Cerrar', '閉じる'],
  移除: ['Remove', 'Quitar', '削除'],
  语言: ['Language', 'Idioma', '言語'],
  选择界面语言: [
    'Choose the interface language',
    'Elige el idioma de la interfaz',
    '表示言語を選択します'
  ],

  // categories
  全部: ['All', 'Todos', 'すべて'],
  我的: ['Mine', 'Mis voces', 'マイボイス'],
  角色: ['Characters', 'Personajes', 'キャラクター'],
  搞怪: ['Funny', 'Divertidas', 'おもしろ'],
  深沉: ['Deep', 'Graves', '低音'],
  高音: ['High', 'Agudas', '高音'],
  机械: ['Robotic', 'Robóticas', 'メカ'],
  环境: ['Ambient', 'Ambiente', '環境'],
  '＋ 添加音效': ['+ Add sound', '+ Añadir sonido', '＋ 音を追加'],
  添加音效: ['Add sound', 'Añadir sonido', '音を追加'],
  添加到分类: ['Add to category', 'Añadir a categoría', 'カテゴリに追加'],
  '上传 MP3 / WAV / OGG，最大 5 MB、15 秒。': [
    'Upload MP3 / WAV / OGG, up to 5 MB and 15 s.',
    'Sube MP3 / WAV / OGG, máx. 5 MB y 15 s.',
    'MP3 / WAV / OGG（5 MB・15 秒まで）をアップロード。'
  ],
  '用一句话描述你想要的声音。': [
    'Describe the sound you want in one sentence.',
    'Describe el sonido que quieres en una frase.',
    '欲しい音を一文で説明してください。'
  ],
  '雷雨交加，远处有雷声': [
    'Thunderstorm with distant thunder',
    'Tormenta con truenos lejanos',
    '遠くで雷が鳴る雷雨'
  ],
  '8-bit 游戏升级音效': [
    '8-bit level up sound',
    'Sonido de subir de nivel 8-bit',
    '8ビットのレベルアップ音'
  ],
  科幻激光枪发射: [
    'Sci-fi laser gun shot',
    'Disparo de pistola láser de ciencia ficción',
    'SFレーザー銃の発射音'
  ],
  电影感低音重击: [
    'Cinematic deep bass hit',
    'Golpe de bajo cinematográfico',
    '映画のような重低音ヒット'
  ],
  观众欢呼鼓掌: [
    'Crowd cheering and applause',
    'Público vitoreando y aplaudiendo',
    '観客の歓声と拍手'
  ],
  玻璃杯打碎: ['Glass shattering', 'Cristal rompiéndose', 'グラスが割れる音'],
  '✨ AI 生成': ['✨ AI generate', '✨ Generar con IA', '✨ AI 生成'],
  上传音频: ['Upload audio', 'Subir audio', '音声をアップロード'],
  '上传 MP3 / WAV / OGG，最大 5 MB、15 秒，保存在“我的”。': [
    'Upload MP3 / WAV / OGG, up to 5 MB and 15 s. Saved under “Mine”.',
    'Sube MP3 / WAV / OGG, máx. 5 MB y 15 s. Se guarda en «Mías».',
    'MP3 / WAV / OGG（5 MB・15 秒まで）をアップロード。「マイ」に保存されます。'
  ],
  音效名称: ['Sound name', 'Nombre del sonido', '効果音の名前'],
  '选择 MP3 / WAV / OGG 文件': [
    'Choose MP3 / WAV / OGG file',
    'Elegir archivo MP3 / WAV / OGG',
    'MP3 / WAV / OGG ファイルを選択'
  ],
  添加到音效板: ['Add to soundboard', 'Añadir al soundboard', 'サウンドボードに追加'],
  '仅支持 MP3 / WAV / OGG 文件': [
    'Only MP3 / WAV / OGG files are supported',
    'Solo archivos MP3 / WAV / OGG',
    'MP3 / WAV / OGG のみ対応'
  ],
  '文件不能超过 5 MB': [
    'File must be 5 MB or less',
    'El archivo no puede superar 5 MB',
    'ファイルは 5 MB 以下にしてください'
  ],
  '音频不能超过 15 秒': [
    'Audio must be 15 s or less',
    'El audio no puede superar 15 s',
    '音声は 15 秒以内にしてください'
  ],
  音效已添加: ['Sound added', 'Sonido añadido', '効果音を追加しました'],
  添加失败: ['Failed to add', 'Error al añadir', '追加に失敗しました'],
  欢呼: ['Cheer', 'Vítores', '歓声'],
  叮: ['Ding', 'Ding', 'チン'],
  嗖: ['Whoosh', 'Zas', 'シュッ'],
  啵: ['Pop', 'Pop', 'ポン'],
  响指: ['Snap', 'Chasquido', '指パッチン'],
  金币: ['Coin', 'Moneda', 'コイン'],
  当当: ['Ta-da', 'Ta-chán', 'ジャーン'],
  亲亲: ['Kiss', 'Beso', 'チュッ'],
  敲头: ['Bonk', 'Bonk', 'ボンク'],
  风铃: ['Wind Chime', 'Campanilla', '風鈴'],
  弹簧: ['Boing', 'Boing', 'ボヨン'],
  吱吱: ['Squeak', 'Chillido', 'キュッ'],
  噗噗: ['Toot', 'Pedo', 'プー'],
  滑哨: ['Slide Whistle', 'Silbato', 'スライドホイッスル'],
  鹅叫: ['Honk', 'Graznido', 'ガチョウ'],
  吐泡泡: ['Bubbles', 'Burbujas', 'あぶく'],
  卡通跑: ['Cartoon Run', 'Carrera', 'ダッシュ'],
  晕: ['Dizzy', 'Mareo', 'めまい'],
  打嗝: ['Hiccup', 'Hipo', 'しゃっくり'],
  升级: ['Level Up', 'Subir nivel', 'レベルアップ'],
  游戏结束: ['Game Over', 'Fin del juego', 'ゲームオーバー'],
  跳跃: ['Jump', 'Salto', 'ジャンプ'],
  受击: ['Hit', 'Golpe', 'ヒット'],
  挥剑: ['Sword', 'Espada', '剣'],
  拾取: ['Pickup', 'Recoger', 'アイテム取得'],
  射击: ['Shoot', 'Disparo', '射撃'],
  治疗: ['Heal', 'Curar', '回復'],
  警报: ['Warning', 'Aviso', '警告'],
  选择: ['Select', 'Seleccionar', '選択'],
  猫叫: ['Cat', 'Gato', 'ネコ'],
  狗叫: ['Dog', 'Perro', 'イヌ'],
  鸟鸣: ['Bird', 'Pájaro', '鳥'],
  牛叫: ['Cow', 'Vaca', 'ウシ'],
  鸭子: ['Duck', 'Pato', 'アヒル'],
  青蛙: ['Frog', 'Rana', 'カエル'],
  猫头鹰: ['Owl', 'Búho', 'フクロウ'],
  狼嚎: ['Wolf', 'Lobo', 'オオカミ'],
  猪叫: ['Pig', 'Cerdo', 'ブタ'],
  公鸡: ['Rooster', 'Gallo', 'ニワトリ'],
  蟋蟀: ['Cricket', 'Grillo', 'コオロギ'],
  蜜蜂: ['Bee', 'Abeja', 'ミツバチ'],
  海浪: ['Ocean', 'Océano', '波'],
  篝火: ['Campfire', 'Fogata', '焚き火'],
  溪流: ['Stream', 'Arroyo', '小川'],
  钟摆: ['Tick Tock', 'Tic Tac', '振り子'],
  关门: ['Door', 'Puerta', 'ドア'],
  脚步: ['Footsteps', 'Pasos', '足音'],
  警笛: ['Siren', 'Sirena', 'サイレン'],
  钟声: ['Church Bell', 'Campanas', '鐘'],
  呃: ['Bruh', 'Bruh', 'えぇ'],
  哎哟: ['Oof', 'Ouch', 'うっ'],
  戏剧冲击: ['Dramatic Hit', 'Golpe dramático', 'ドラマチック'],
  尴尬: ['Awkward', 'Incómodo', '気まずい'],
  不祥: ['Ominous', 'Siniestro', '不吉'],
  失败号: ['Womp Womp', 'Womp Womp', 'ワンワン'],
  唱片刮擦: ['Record Scratch', 'Scratch', 'スクラッチ'],
  重底鼓: ['Heavy Kick', 'Bombo fuerte', '重いキック'],
  边击: ['Rim', 'Aro', 'リム'],
  拍手声: ['Hand Clap', 'Palmada', 'ハンドクラップ'],
  吊镲: ['Crash', 'Crash', 'クラッシュ'],
  叮叮镲: ['Ride', 'Ride', 'ライド'],
  低音通鼓: ['Low Tom', 'Tom grave', 'ロータム'],
  牛铃: ['Cowbell', 'Cencerro', 'カウベル'],
  康加鼓: ['Conga', 'Conga', 'コンガ'],
  铃鼓: ['Tambourine', 'Pandereta', 'タンバリン'],
  红色警报: ['Red Alert', 'Alerta roja', 'レッドアラート'],
  传送: ['Teleport', 'Teletransporte', 'テレポート'],
  曲速: ['Warp', 'Salto warp', 'ワープ'],
  滴: ['Beep', 'Bip', 'ピッ'],
  错误提示: ['Error', 'Error', 'エラー'],
  成功提示: ['Success', 'Éxito', '成功'],
  解锁: ['Unlock', 'Desbloquear', 'ロック解除'],
  嗡鸣: ['Hum', 'Zumbido', 'うなり'],
  梗音效: ['Meme / SFX', 'Meme / SFX', 'ミーム / SFX'],
  鼓组: ['Drums', 'Batería', 'ドラム'],
  '科幻 / UI': ['Sci-Fi / UI', 'Sci-Fi / UI', 'SF / UI'],
  空气喇叭: ['Air Horn', 'Bocina de aire', 'エアホーン'],
  爆响: ['Vine Boom', 'Vine Boom', 'ブーン'],
  悲伤长号: ['Sad Trombone', 'Trombón triste', '悲しいトロンボーン'],
  敲击梗: ['Rimshot', 'Rimshot', 'リムショット'],
  错误蜂鸣: ['Wrong Buzzer', 'Zumbador de error', '不正解ブザー'],
  爆炸: ['Explosion', 'Explosión', '爆発'],
  风声: ['Wind', 'Viento', '風'],
  雨声: ['Rain', 'Lluvia', '雨'],
  雷声: ['Thunder', 'Trueno', '雷'],
  底鼓: ['Kick', 'Bombo', 'キック'],
  军鼓: ['Snare', 'Caja', 'スネア'],
  踩镲: ['Hi-Hat', 'Hi-Hat', 'ハイハット'],
  通鼓: ['Tom', 'Tom', 'タム'],
  激光: ['Laser', 'Láser', 'レーザー'],
  能量提升: ['Power Up', 'Power Up', 'パワーアップ'],
  点击: ['Click', 'Clic', 'クリック'],
  扫描: ['Scan', 'Escaneo', 'スキャン'],
  热门: ['Popular', 'Populares', '人気'],
  游戏: ['Gaming', 'Juegos', 'ゲーム'],
  动物: ['Animals', 'Animales', '動物'],
  我的声音: ['My voice', 'Mi voz', 'マイボイス'],
  'AI 生成': ['AI generated', 'Generado con IA', 'AI 生成'],

  创建我的声音: ['Create my voice', 'Crear mi voz', 'マイボイスを作成'],
  返回: ['Back', 'Volver', '戻る'],
  'AI 声音': ['AI voice', 'Voz de IA', 'AIボイス'],
  调制声音: ['Tuned voice', 'Voz ajustada', '調整ボイス'],
  '上传一段录音，克隆出专属音色': [
    'Upload a recording to clone a unique timbre',
    'Sube una grabación para clonar un timbre único',
    '録音をアップロードして固有の音色を作成'
  ],
  '调整音调、音色和各种效果，保存为预设': [
    'Tweak pitch, timbre and effects, save as a preset',
    'Ajusta tono, timbre y efectos y guárdalo',
    'ピッチ・音色・エフェクトを調整してプリセット保存'
  ],
  图标: ['Icon', 'Icono', 'アイコン'],
  以此为起点: ['Start from', 'Empezar desde', 'ベースにする'],
  '保存后会自动选中，对着麦克风说话即可试听，之后还能继续微调。': [
    'It will be selected after saving; speak into the mic to preview and keep tweaking.',
    'Se seleccionará al guardar; habla al micrófono para probar y sigue ajustando.',
    '保存後に自動で選択されます。マイクに話して試聴し、さらに調整できます。'
  ],
  保存并使用: ['Save and use', 'Guardar y usar', '保存して使用'],
  还没有自己的声音: [
    'No voices of your own yet',
    'Aún no tienes voces propias',
    'まだマイボイスがありません'
  ],
  '创建我的 AI 声音': ['Create my AI voice', 'Crear mi voz IA', 'マイ AI ボイスを作成'],
  还没有自己的音效: [
    'No sounds of your own yet',
    'Aún no tienes sonidos propios',
    'まだマイサウンドがありません'
  ],
  '用 AI 生成，或上传一段 15 秒内的音频': [
    'Generate with AI, or upload audio up to 15 s',
    'Genera con IA o sube un audio de hasta 15 s',
    'AI で生成、または 15 秒以内の音声をアップロード'
  ],
  '上传一段 3~30 秒的清晰人声（单人、无背景音乐，不超过 5MB），即可生成专属 AI 声音。请仅使用你本人或已获授权的声音。':
    [
      'Upload 3-30 s of clear speech (one speaker, no background music, up to 5 MB) to create your own AI voice. Only use your own voice or one you have permission to use.',
      'Sube 3-30 s de voz clara (una persona, sin música, hasta 5 MB) para crear tu voz IA. Usa solo tu propia voz o una con permiso.',
      '3〜30 秒のクリアな音声（1 人・BGM なし・5MB 以下）をアップロードして AI ボイスを作成します。ご自身または許可を得た声のみ使用してください。'
    ],
  选择音频文件: ['Choose audio file', 'Elegir archivo de audio', '音声ファイルを選択'],
  给声音起个名字: ['Name your voice', 'Ponle un nombre', 'ボイス名を入力'],
  开始创建: ['Create', 'Crear', '作成'],
  创建失败: ['Creation failed', 'Error al crear', '作成に失敗しました'],
  '已创建：{name}': ['Created: {name}', 'Creada: {name}', '作成しました：{name}'],
  '音频不能超过 5MB': [
    'Audio must be 5 MB or smaller',
    'El audio no puede superar 5 MB',
    '音声は 5MB 以下にしてください'
  ],
  不支持的音频格式: [
    'Unsupported audio format',
    'Formato de audio no compatible',
    '未対応の音声形式です'
  ],
  '网络异常，请检查网络后重试': [
    'Network error, please try again',
    'Error de red, inténtalo de nuevo',
    'ネットワークエラーです。再試行してください'
  ],
  // voices
  'AI 男声': ['AI Man', 'Hombre IA', 'AI 男性'],
  'AI 元气少女': ['AI E-girl', 'Chica e-girl IA', 'AI 元気な少女'],
  'AI 老爷爷': ['AI Grandpa', 'Abuelo IA', 'AI おじいさん'],
  'AI 变声约有 0.4 秒延迟，建议戴耳机': [
    'AI voices lag about 0.4 s; headphones recommended',
    'Las voces IA tienen ~0,4 s de retardo; usa auriculares',
    'AI ボイスは約 0.4 秒遅れます。ヘッドホン推奨'
  ],
  'AI 模型文件缺失': [
    'AI model files are missing',
    'Faltan los archivos del modelo IA',
    'AI モデルファイルが見つかりません'
  ],
  原声: ['Original', 'Original', 'オリジナル'],
  战术耳麦: ['Tactical Headset', 'Auricular táctico', 'タクティカルヘッドセット'],
  扩音喇叭: ['Loudspeaker', 'Megáfono', '拡声器'],
  电台: ['Radio', 'Radio', 'ラジオ'],
  少女: ['Young Girl', 'Chica joven', '少女'],
  小孩: ['Kid', 'Niño', '子ども'],
  老人: ['Old Man', 'Anciano', 'おじいさん'],
  反派: ['Villain', 'Villano', '悪役'],
  花栗鼠: ['Chipmunk', 'Ardilla', 'シマリス'],
  外星人: ['Alien', 'Alienígena', '宇宙人'],
  香蕉: ['Banana', 'Plátano', 'バナナ'],
  低沉大叔: ['Deep Uncle', 'Voz grave', '渋いおじさん'],
  怪兽: ['Monster', 'Monstruo', '怪獣'],
  旁白: ['Narrator', 'Narrador', 'ナレーター'],
  精灵: ['Fairy', 'Hada', '妖精'],
  机器人: ['Robot', 'Robot', 'ロボット'],
  半机械: ['Cyborg', 'Cíborg', 'サイボーグ'],
  山洞: ['Cave', 'Cueva', '洞窟'],
  大厅: ['Hall', 'Sala', 'ホール'],

  // sounds
  掌声: ['Applause', 'Aplausos', '拍手'],
  笑声: ['Laughter', 'Risas', '笑い声'],
  鼓点: ['Drum', 'Tambor', 'ドラム'],
  喇叭: ['Horn', 'Bocina', 'ホーン'],
  铃声: ['Bell', 'Campana', 'ベル'],
  哇: ['Wow', 'Guau', 'ワオ'],
  失败: ['Fail', 'Fallo', '失敗'],
  胜利: ['Victory', 'Victoria', '勝利'],

  // status toasts
  已暂停: ['Paused', 'En pausa', '一時停止しました'],
  变声已开启: ['Voice changer on', 'Cambio de voz activado', 'ボイスチェンジを開始しました'],
  麦克风已开启: ['Microphone on', 'Micrófono activado', 'マイクをオンにしました'],
  麦克风已静音: ['Microphone muted', 'Micrófono silenciado', 'マイクをミュートしました'],
  '变声引擎启动失败：{err}': [
    'Failed to start the voice engine: {err}',
    'No se pudo iniciar el motor de voz: {err}',
    'ボイスエンジンを起動できませんでした：{err}'
  ],
  '正在使用扬声器，建议戴耳机，避免麦克风收到输出产生啸叫': [
    'Using speakers. Wear headphones to avoid feedback from the microphone.',
    'Estás usando altavoces. Usa auriculares para evitar acoples con el micrófono.',
    'スピーカーを使用中です。ハウリングを防ぐためヘッドホンの使用をおすすめします'
  ],
  '检测到啸叫，已自动抑制': [
    'Feedback detected and suppressed automatically',
    'Se detectó un acople y se suprimió automáticamente',
    'ハウリングを検出し、自動で抑制しました'
  ],
  已从快捷栏移除: [
    'Removed from the quick bar',
    'Quitado de la barra rápida',
    'クイックバーから外しました'
  ],
  '已固定到小键盘 {slot}': [
    'Pinned to numpad {slot}',
    'Fijado en el teclado numérico {slot}',
    'テンキー {slot} に割り当てました'
  ],
  音效文件丢失: [
    'Sound file is missing',
    'Falta el archivo de sonido',
    'サウンドファイルが見つかりません'
  ],
  音效无法播放: [
    'Unable to play this sound',
    'No se puede reproducir el sonido',
    'サウンドを再生できません'
  ],
  音效已生成: [
    'Sound effect generated',
    'Efecto de sonido generado',
    'サウンドエフェクトを生成しました'
  ],
  '已保存：{name}': ['Saved: {name}', 'Guardado: {name}', '保存しました：{name}'],
  快捷键已清除: ['Shortcut cleared', 'Atajo eliminado', 'ショートカットを解除しました'],
  '该按键已被占用，请换一个': [
    'That key is already in use. Pick another one.',
    'Esa tecla ya está en uso. Elige otra.',
    'このキーは使用中です。別のキーを選んでください'
  ],
  '快捷键已设为 {key}': [
    'Shortcut set to {key}',
    'Atajo asignado a {key}',
    'ショートカットを {key} に設定しました'
  ],
  '快捷键被其他程序占用：{keys}': [
    'Shortcuts taken by another app: {keys}',
    'Atajos ocupados por otra aplicación: {keys}',
    '他のアプリがショートカットを使用中：{keys}'
  ],
  已恢复预设: ['Preset restored', 'Preajuste restaurado', 'プリセットに戻しました'],
  已删除: ['Deleted', 'Eliminado', '削除しました'],
  已修改: ['modified', 'modificado', '変更済み'],
  没有匹配的声音: [
    'No matching voices',
    'No hay voces que coincidan',
    '一致するボイスがありません'
  ],
  '调好参数后，点「另存为」保存你的声音': [
    'Tweak the parameters, then click "Save as" to keep your voice',
    'Ajusta los parámetros y pulsa «Guardar como» para conservar tu voz',
    'パラメータを調整して「名前を付けて保存」でマイボイスに追加できます'
  ],

  // shortcuts view
  '声音预设（小键盘）': [
    'Voice presets (numpad)',
    'Preajustes de voz (teclado numérico)',
    'ボイスプリセット（テンキー）'
  ],
  '把常用的声音固定到小键盘的 0-9、Del、Enter 这 12 个按键上，在任何页面按对应按键即可切换，布局与实际小键盘一致。':
    [
      'Pin your favorite voices to the 12 numpad keys (0-9, Del, Enter). Press the matching key on any page to switch voices. The layout mirrors a real numpad.',
      'Fija tus voces favoritas en las 12 teclas del teclado numérico (0-9, Supr, Intro). Pulsa la tecla correspondiente en cualquier página para cambiar de voz. La disposición es la de un teclado numérico real.',
      'よく使うボイスをテンキーの 12 個のキー（0-9、Del、Enter）に割り当てます。どの画面でも対応するキーを押すと切り替わります。配置は実際のテンキーと同じです。'
    ],
  未设置: ['Not set', 'Sin asignar', '未設定'],
  '选择小键盘 {slot} 的声音': [
    'Choose a voice for numpad {slot}',
    'Elige una voz para el teclado numérico {slot}',
    'テンキー {slot} のボイスを選択'
  ],
  清除此按键: ['Clear this key', 'Borrar esta tecla', 'このキーを解除'],
  游戏中使用: ['Use in games', 'Usar en juegos', 'ゲーム中に使う'],
  '开启后，窗口在后台或游戏全屏时也能切换声音。为避免和游戏按键冲突，需要同时按住修饰键，且只有已设置的按键会被占用，音效板和 AI 音效的字母键同样需要修饰键（如 {mod}+Q）。':
    [
      'When enabled, you can switch voices even while the window is in the background or a game is fullscreen. To avoid clashing with game keys, a modifier key must be held, and only keys you have set are taken. Soundboard and AI sound letter keys also need the modifier (e.g. {mod}+Q).',
      'Al activarlo, puedes cambiar de voz aunque la ventana esté en segundo plano o haya un juego a pantalla completa. Para no chocar con las teclas del juego, hay que mantener pulsada una tecla modificadora, y solo se ocupan las teclas que hayas asignado. Las letras del panel de sonidos y de los sonidos con IA también requieren el modificador (p. ej. {mod}+Q).',
      '有効にすると、ウィンドウがバックグラウンドでもゲームが全画面でもボイスを切り替えられます。ゲームのキーと競合しないよう修飾キーの同時押しが必要で、設定したキーだけが使用されます。サウンドボードと AI サウンドの文字キーにも修飾キーが必要です（例：{mod}+Q）。'
    ],
  启用全局快捷键: [
    'Enable global shortcuts',
    'Activar atajos globales',
    'グローバルショートカットを有効にする'
  ],
  修饰键: ['Modifier key', 'Tecla modificadora', '修飾キー'],
  '例如 {mod}+小键盘 1': [
    'e.g. {mod}+Numpad 1',
    'p. ej. {mod}+Teclado numérico 1',
    '例：{mod}+テンキー 1'
  ],
  音效板快捷键: [
    'Soundboard shortcuts',
    'Atajos del panel de sonidos',
    'サウンドボードのショートカット'
  ],
  '点击按键后按下新按键进行修改，Backspace 清除，Esc 取消。': [
    'Click a key, then press the new key to change it. Backspace clears, Esc cancels.',
    'Haz clic en una tecla y pulsa la nueva para cambiarla. Retroceso la borra y Esc cancela.',
    'キーをクリックして新しいキーを押すと変更できます。Backspace で解除、Esc でキャンセル。'
  ],
  点击设置快捷键: [
    'Click to set a shortcut',
    'Haz clic para asignar un atajo',
    'クリックしてショートカットを設定'
  ],
  '按键…': ['Press a key…', 'Pulsa una tecla…', 'キーを押す…'],
  快捷键说明: ['Shortcut reference', 'Referencia de atajos', 'ショートカット一覧'],
  '开/关变声': [
    'Toggle voice changer',
    'Activar/desactivar cambio de voz',
    'ボイスチェンジのオン/オフ'
  ],
  小键盘: ['Numpad', 'Teclado numérico', 'テンキー'],
  '切换已固定（📌）的声音': [
    'Switch to a pinned (📌) voice',
    'Cambiar a una voz fijada (📌)',
    '固定（📌）したボイスに切り替え'
  ],
  '上/下一个声音': ['Previous / next voice', 'Voz anterior / siguiente', '前 / 次のボイス'],
  静音: ['Mute', 'Silenciar', 'ミュート'],
  听自己: ['Hear yourself', 'Escucharte', 'モニター'],
  '显示/隐藏调音面板': [
    'Show/hide tuning panel',
    'Mostrar/ocultar panel de ajuste',
    '調整パネルの表示/非表示'
  ],
  '声音/音效板': ['Voices / Soundboard', 'Voces / Panel de sonidos', 'ボイス / サウンドボード'],
  音效: ['Sounds', 'Sonidos', 'サウンド'],

  // soundboard & AI sfx
  '生成中…': ['Generating…', 'Generando…', '生成中…'],
  '✨ AI 生成音效': ['✨ Generate AI sound', '✨ Generar sonido con IA', '✨ AI でサウンド生成'],
  'AI 生成音效': ['Generate AI sound', 'Generar sonido con IA', 'AI サウンド生成'],
  '用一句话描述你想要的声音，生成后会保存在“我的”。': [
    'Describe the sound you want in one sentence. It will be saved under "Mine".',
    'Describe el sonido que quieres en una frase. Se guardará en «Mis voces».',
    '欲しいサウンドを一文で説明してください。生成後は「マイボイス」に保存されます。'
  ],
  '例如：雷雨交加，远处有雷声': [
    'e.g. A thunderstorm with distant thunder',
    'p. ej. Tormenta con truenos a lo lejos',
    '例：遠くで雷が鳴る雷雨'
  ],
  时长: ['Duration', 'Duración', '長さ'],
  '{n} 秒': ['{n} s', '{n} s', '{n} 秒'],
  开始生成: ['Generate', 'Generar', '生成する'],
  '生成中，请稍候…': [
    'Generating, please wait…',
    'Generando, espera un momento…',
    '生成中です。しばらくお待ちください…'
  ],

  // audio settings
  音频设备: ['Audio devices', 'Dispositivos de audio', 'オーディオデバイス'],
  '输入（麦克风）': ['Input (microphone)', 'Entrada (micrófono)', '入力（マイク）'],
  '输出（耳机 / 扬声器）': [
    'Output (headphones / speakers)',
    'Salida (auriculares / altavoces)',
    '出力（ヘッドホン / スピーカー）'
  ],
  系统默认: ['System default', 'Predeterminado del sistema', 'システムの既定'],
  '在游戏或 Discord 里，把麦克风选为 FineVoice 虚拟麦克风。': [
    'In games or Discord, select the FineVoice virtual microphone as your mic.',
    'En juegos o Discord, elige el micrófono virtual de FineVoice como micrófono.',
    'ゲームや Discord では、マイクに FineVoice 仮想マイクを選択してください。'
  ],
  虚拟麦克风: ['Virtual microphone', 'Micrófono virtual', '仮想マイク'],
  '把变声后的声音送入 VB-Cable 虚拟声卡，其他软件就能把它当作麦克风使用。': [
    'Send the changed voice into the VB-Cable virtual audio device so other apps can use it as a microphone.',
    'Envía la voz modificada al dispositivo de audio virtual VB-Cable para que otras aplicaciones la usen como micrófono.',
    '変換後の声を VB-Cable 仮想サウンドカードへ送り、他のアプリからマイクとして使えるようにします。'
  ],
  '点“下载并安装 VB-Cable”（免费，来自 VB-Audio 官网），在弹出的安装程序里选 Install Driver，完成后重启电脑，再点“重新检测”。':
    [
      'Click "Download and install VB-Cable" (free, from the VB-Audio website), choose Install Driver in the installer, restart your PC, then click "Detect again".',
      'Pulsa «Descargar e instalar VB-Cable» (gratis, del sitio de VB-Audio), elige Install Driver en el instalador, reinicia el PC y pulsa «Detectar de nuevo».',
      '「VB-Cable をダウンロードしてインストール」（無料・VB-Audio 公式）をクリックし、インストーラーで Install Driver を選択、PC を再起動してから「再検出」をクリックします。'
    ],
  '开启下方“推送到虚拟麦克风”。': [
    'Turn on "Send to virtual microphone" below.',
    'Activa «Enviar al micrófono virtual» más abajo.',
    '下の「仮想マイクに送信」をオンにします。'
  ],
  '在 Discord、游戏、会议软件里把麦克风选为': [
    'In Discord, games, or meeting apps, select this as your microphone:',
    'En Discord, juegos o apps de reuniones, elige como micrófono:',
    'Discord・ゲーム・会議アプリでマイクに次を選択します：'
  ],
  '“输出”选你的耳机；想听自己时打开“听自己”。': [
    'Choose your headphones as "Output"; turn on "Hear yourself" to monitor your voice.',
    'Elige tus auriculares en «Salida»; activa «Escucharte» para oírte.',
    '「出力」にヘッドホンを選択し、自分の声を聞くときは「モニター」をオンにします。'
  ],
  '已检测到：{name}': ['Detected: {name}', 'Detectado: {name}', '検出しました：{name}'],
  '未检测到 VB-Cable': [
    'VB-Cable not detected',
    'VB-Cable no detectado',
    'VB-Cable が見つかりません'
  ],
  重新检测: ['Detect again', 'Detectar de nuevo', '再検出'],
  已开启: ['On', 'Activado', 'オン'],
  已关闭: ['Off', 'Desactivado', 'オフ'],
  首次使用需安装驱动: [
    'Driver install needed on first use',
    'Se instala el controlador la primera vez',
    '初回はドライバーのインストールが必要です'
  ],
  请重启电脑后生效: [
    'Restart your PC to take effect',
    'Reinicia el PC para aplicar',
    'PC を再起動すると有効になります'
  ],
  '驱动已安装，请手动重启电脑后生效': [
    'Driver installed. Please restart your PC manually.',
    'Controlador instalado. Reinicia el PC manualmente.',
    'ドライバーをインストールしました。PC を手動で再起動してください。'
  ],
  '正在从 VB-Audio 官网下载…': [
    'Downloading from the VB-Audio website…',
    'Descargando desde el sitio de VB-Audio…',
    'VB-Audio 公式サイトからダウンロード中…'
  ],
  '安装程序已启动，安装完成后重启电脑': [
    'Installer started. Restart your PC after the installation finishes.',
    'Instalador iniciado. Reinicia el PC cuando termine la instalación.',
    'インストーラーを起動しました。完了後に PC を再起動してください'
  ],
  '下载中…': ['Downloading…', 'Descargando…', 'ダウンロード中…'],
  '下载并安装 VB-Cable': [
    'Download and install VB-Cable',
    'Descargar e instalar VB-Cable',
    'VB-Cable をダウンロードしてインストール'
  ],
  推送到虚拟麦克风: [
    'Send to virtual microphone',
    'Enviar al micrófono virtual',
    '仮想マイクに送信'
  ],
  音量与延迟: ['Volume & latency', 'Volumen y latencia', '音量と遅延'],
  输入增益: ['Input gain', 'Ganancia de entrada', '入力ゲイン'],
  输出音量: ['Output volume', 'Volumen de salida', '出力音量'],
  听自己音量: ['Monitor volume', 'Volumen de escucha', 'モニター音量'],
  低延迟: ['Low latency', 'Baja latencia', '低遅延'],
  均衡: ['Balanced', 'Equilibrado', 'バランス'],
  高稳定: ['High stability', 'Alta estabilidad', '高安定'],
  降噪: ['Noise reduction', 'Reducción de ruido', 'ノイズ除去'],

  // inspector & bar
  调音: ['Tune', 'Ajustes', '調整'],
  '收起（T）': ['Collapse (T)', 'Contraer (T)', '閉じる (T)'],
  固定到快捷栏: ['Pin to quick bar', 'Fijar en la barra rápida', 'クイックバーに固定'],
  音调: ['Pitch', 'Tono', 'ピッチ'],
  '音色（男 ↔ 女）': ['Timbre (male ↔ female)', 'Timbre (masculino ↔ femenino)', '音色（男 ↔ 女）'],
  混响: ['Reverb', 'Reverberación', 'リバーブ'],
  回声: ['Echo', 'Eco', 'エコー'],
  失真: ['Distortion', 'Distorsión', 'ディストーション'],
  环调: ['Ring mod', 'Modulación en anillo', 'リングモジュレーション'],
  合唱: ['Chorus', 'Coro', 'コーラス'],
  颤音: ['Tremolo', 'Trémolo', 'トレモロ'],
  电话声: ['Telephone', 'Teléfono', '電話'],
  电话里的声音: ['On the phone', 'Por teléfono', '電話の声'],
  对讲机: ['Walkie-talkie', 'Walkie-talkie', 'トランシーバー'],
  幽灵: ['Ghost', 'Fantasma', 'ゴースト'],
  外星生物: ['Alien creature', 'Criatura alienígena', '宇宙生物'],
  '机器人 2.0': ['Robot 2.0', 'Robot 2.0', 'ロボット 2.0'],
  戴立克: ['Dalek', 'Dalek', 'ダーレク'],
  声音名称: ['Voice name', 'Nombre de la voz', 'ボイス名'],
  另存为: ['Save as', 'Guardar como', '名前を付けて保存'],
  恢复预设: ['Restore preset', 'Restaurar preajuste', 'プリセットに戻す'],
  展开控制条: ['Expand control bar', 'Expandir barra de control', 'コントロールバーを開く'],
  '静音（M）': ['Mute (M)', 'Silenciar (M)', 'ミュート (M)'],
  '开/关变声（空格），滚轮切换声音': [
    'Toggle voice changer (Space); scroll to switch voices',
    'Activar/desactivar (Espacio); usa la rueda para cambiar de voz',
    'ボイスチェンジのオン/オフ（スペース）、ホイールでボイス切替'
  ],
  '听自己（H）': ['Hear yourself (H)', 'Escucharte (H)', 'モニター (H)'],
  '输入 / 输出设置': ['Input / output settings', 'Ajustes de entrada / salida', '入力 / 出力設定'],
  '输入 / 麦克风': ['Input / microphone', 'Entrada / micrófono', '入力 / マイク'],
  '输出 / 耳机': ['Output / headphones', 'Salida / auriculares', '出力 / ヘッドホン'],
  '声音调节 ›': ['Voice tuning ›', 'Ajuste de voz ›', 'ボイス調整 ›'],
  '更多音频设置 ⚙': ['More audio settings ⚙', 'Más ajustes de audio ⚙', 'その他のオーディオ設定 ⚙'],

  // file voice
  变声文件: ['Convert file', 'Convertir archivo', 'ファイル変換'],
  选择处理方式: ['Choose how to process', 'Elige cómo procesar', '処理方法を選択'],
  本地模型: ['Local model', 'Modelo local', 'ローカルモデル'],
  '在线 FineVoice': ['FineVoice online', 'FineVoice en línea', 'FineVoice オンライン'],
  '在本机运行模型，文件不会上传，速度取决于你的电脑性能。': [
    'Runs the model on this computer. Files are not uploaded; speed depends on your hardware.',
    'Ejecuta el modelo en este equipo. Los archivos no se suben; la velocidad depende de tu hardware.',
    'このパソコン上でモデルを実行します。ファイルはアップロードされず、速度はパソコンの性能によります。'
  ],
  '使用 FineVoice 云端服务，处理更快，需要填写 FineVoice API Key。': [
    'Uses the FineVoice cloud service for faster processing. Requires a FineVoice API Key.',
    'Usa el servicio en la nube de FineVoice para procesar más rápido. Requiere una API Key de FineVoice.',
    'FineVoice クラウドサービスで高速に処理します。FineVoice API キーが必要です。'
  ],
  '1. 选择音频': ['1. Choose audio', '1. Elige el audio', '1. 音声を選択'],
  '2. 选择声音': ['2. Choose a voice', '2. Elige una voz', '2. ボイスを選択'],
  '3. 参数': ['3. Parameters', '3. Parámetros', '3. パラメータ'],
  '拖入音频文件，或点击选择': [
    'Drop an audio file, or click to choose',
    'Suelta un archivo de audio o haz clic para elegir',
    '音声ファイルをドロップ、またはクリックして選択'
  ],
  点击更换: ['click to change', 'clic para cambiar', 'クリックして変更'],
  '支持 MP3 / WAV / M4A / FLAC / MP4，最长 10 分钟': [
    'MP3 / WAV / M4A / FLAC / MP4 supported, up to 10 minutes',
    'Admite MP3 / WAV / M4A / FLAC / MP4, hasta 10 minutos',
    'MP3 / WAV / M4A / FLAC / MP4 に対応、最長 10 分'
  ],
  输出格式: ['Output format', 'Formato de salida', '出力形式'],
  开始转换: ['Start converting', 'Iniciar conversión', '変換開始'],
  半音: ['semitones', 'semitonos', '半音'],
  '正在转换…': ['Converting…', 'Convirtiendo…', '変換中…'],
  '已保存：{path}': ['Saved: {path}', 'Guardado: {path}', '保存しました：{path}'],
  已取消: ['Cancelled', 'Cancelado', 'キャンセルしました'],
  '文件过长，最长 10 分钟': [
    'File too long (max 10 minutes)',
    'Archivo demasiado largo (máx. 10 minutos)',
    'ファイルが長すぎます（最長10分）'
  ],
  无法读取该音频文件: [
    'Could not read this audio file',
    'No se pudo leer este archivo de audio',
    'この音声ファイルを読み込めません'
  ],
  额外音调: ['Extra pitch', 'Tono extra', '追加ピッチ'],
  '输出格式：WAV': ['Output format: WAV', 'Formato de salida: WAV', '出力形式：WAV'],
  效果音色: ['Effect voices', 'Voces con efectos', 'エフェクトボイス'],
  选择声音: ['Choose a voice', 'Elige una voz', 'ボイスを選択'],
  更换: ['Change', 'Cambiar', '変更'],
  '还没有 AI 声音': ['No AI voices yet', 'Aún no hay voces de IA', 'AI ボイスはまだありません'],
  'AI 转换为 16 kHz 单声道 WAV，耗时较长，请耐心等待。': [
    'AI output is 16 kHz mono WAV and takes a while to render.',
    'La salida de IA es WAV mono de 16 kHz y tarda en procesarse.',
    'AI 変換は 16 kHz モノラル WAV で、時間がかかります。'
  ],
  音频文件: ['an audio file', 'un archivo de audio', '音声ファイル'],
  '请先选择{what}': [
    'Please choose {what} first',
    'Primero elige {what}',
    '先に{what}を選択してください'
  ],
  该功能即将上线: ['Coming soon', 'Próximamente', 'この機能は近日公開予定です'],

  // about
  实时变声: [
    'Real-time voice changing',
    'Cambio de voz en tiempo real',
    'リアルタイムボイスチェンジ'
  ],
  '低延迟处理麦克风声音，游戏与语音聊天通用': [
    'Low-latency processing of your microphone, for games and voice chat',
    'Procesa el micrófono con baja latencia, para juegos y chat de voz',
    'マイク音声を低遅延で処理。ゲームやボイスチャットで使えます'
  ],
  '一键播放音效，支持 AI 生成与自定义快捷键': [
    'One-click sound playback with AI generation and custom shortcuts',
    'Reproduce sonidos con un clic, con generación por IA y atajos personalizados',
    'ワンクリックで再生。AI 生成とカスタムショートカットに対応'
  ],
  '本地模型处理音频文件，也可接入在线服务': [
    'Process audio files with local models, or connect an online service',
    'Procesa archivos de audio con modelos locales o conecta un servicio en línea',
    'ローカルモデルで音声ファイルを処理。オンラインサービスにも接続可能'
  ],
  '完全免费，开源': [
    'Free and open source',
    'Gratis y de código abierto',
    '完全無料・オープンソース'
  ],
  '没有订阅和功能限制，代码公开可查': [
    'No subscriptions or feature limits; the code is public',
    'Sin suscripciones ni límites de funciones; el código es público',
    'サブスクや機能制限はなく、コードも公開されています'
  ],
  完全免费并开源的实时变声器: [
    'A completely free, open-source real-time voice changer',
    'Un cambiador de voz en tiempo real totalmente gratuito y de código abierto',
    '完全無料のオープンソース・リアルタイムボイスチェンジャー'
  ],
  '版本 {v}': ['Version {v}', 'Versión {v}', 'バージョン {v}'],
  '当前版本 {v}': ['Current version {v}', 'Versión actual {v}', '現在のバージョン {v}'],
  软件更新: ['Software update', 'Actualización', 'ソフトウェア更新'],
  检查更新: ['Check for updates', 'Buscar actualizaciones', '更新を確認'],
  '检查中…': ['Checking…', 'Comprobando…', '確認中…'],
  '检查更新失败，请稍后重试': [
    'Update check failed, please try again later',
    'Error al buscar actualizaciones, inténtalo más tarde',
    '更新の確認に失敗しました。後でもう一度お試しください'
  ],
  已是最新版本: ['You are up to date', 'Ya tienes la última versión', '最新バージョンです'],
  '发现新版本 {v}': [
    'New version {v} available',
    'Nueva versión {v} disponible',
    '新バージョン {v} があります'
  ],
  发现新版本: ['New version available', 'Nueva versión disponible', '新バージョンがあります'],
  立即更新: ['Update now', 'Actualizar ahora', '今すぐ更新'],
  '下载中 {p}%': ['Downloading {p}%', 'Descargando {p}%', 'ダウンロード中 {p}%'],
  重启并安装: ['Restart and install', 'Reiniciar e instalar', '再起動してインストール'],
  '自动更新失败，已打开下载页': [
    'Auto-update failed, opened the download page',
    'Error de actualización automática, se abrió la página de descarga',
    '自動更新に失敗したため、ダウンロードページを開きました'
  ],
  立即查看: ['View now', 'Ver ahora', '今すぐ見る'],
  关注我们: ['Follow us', 'Síguenos', 'フォローする'],

  // main-process messages
  创建声音的推理方式: ['Voice creation method', 'Método para crear la voz', 'ボイス作成の方式'],
  '上传录音到 FineVoice 服务生成，需要登录，无需下载模型。': [
    'The recording is uploaded to the FineVoice service. Requires sign-in; no model download needed.',
    'La grabación se sube al servicio de FineVoice. Requiere iniciar sesión; no hace falta descargar modelos.',
    '録音は FineVoice サービスにアップロードされます。ログインが必要で、モデルのダウンロードは不要です。'
  ],
  '录音只在本机处理，不上传、无需登录，需要先下载下方的说话人编码器。': [
    'The recording is processed on this device only: no upload, no sign-in. Download a speaker encoder below first.',
    'La grabación se procesa solo en este equipo: sin subida ni inicio de sesión. Descarga antes un codificador de voz abajo.',
    '録音はこの端末内でのみ処理され、アップロードもログインも不要です。先に下の話者エンコーダをダウンロードしてください。'
  ],
  线上接口: ['Online API', 'API en línea', 'オンライン API'],
  '请先在“模型”页下载说话人编码器': [
    'Download a speaker encoder on the Models page first',
    'Descarga primero un codificador de voz en la página Modelos',
    '先にモデルページで話者エンコーダをダウンロードしてください'
  ],
  音频太短: ['Audio is too short', 'El audio es demasiado corto', '音声が短すぎます'],
  本地提取失败: [
    'Local extraction failed',
    'Falló la extracción local',
    'ローカル抽出に失敗しました'
  ],
  令牌撤销失败: [
    'Failed to revoke the token',
    'No se pudo revocar el token',
    'トークンの失効に失敗しました'
  ],
  '令牌撤销失败：网络异常': [
    'Failed to revoke the token: network error',
    'No se pudo revocar el token: error de red',
    'トークンの失効に失敗しました：ネットワークエラー'
  ],
  登录失败: ['Sign-in failed', 'Error al iniciar sesión', 'ログインに失敗しました'],
  服务暂不可用: ['Service unavailable', 'Servicio no disponible', 'サービスを利用できません'],
  '请求太频繁，请稍后重试': [
    'Too many requests. Please try again later.',
    'Demasiadas solicitudes. Inténtalo más tarde.',
    'リクエストが多すぎます。しばらくしてからお試しください'
  ],
  '音频不符合要求（需 3~30 秒清晰人声）': [
    'The audio does not meet the requirements (3-30 s of clear speech)',
    'El audio no cumple los requisitos (3-30 s de voz clara)',
    '音声が要件を満たしていません（3〜30 秒のクリアな音声）'
  ],
  服务返回异常: [
    'Unexpected response from the service',
    'Respuesta inesperada del servicio',
    'サービスから予期しない応答がありました'
  ],
  '声音文件异常，请重试': [
    'The voice file is invalid, please retry',
    'El archivo de voz no es válido, inténtalo de nuevo',
    '声ファイルが不正です。再試行してください'
  ],
  '下载声音文件失败，请重试': [
    'Failed to download the voice file, please retry',
    'No se pudo descargar el archivo de voz, inténtalo de nuevo',
    '声ファイルのダウンロードに失敗しました。再試行してください'
  ],
  请输入音效描述: [
    'Please describe the sound effect',
    'Describe el efecto de sonido',
    'サウンドの説明を入力してください'
  ],
  '网络连接失败，请检查网络': [
    'Network error. Please check your connection.',
    'Error de red. Comprueba tu conexión.',
    'ネットワークに接続できません。接続を確認してください'
  ],
  '提示词无效，请修改后重试': [
    'Invalid prompt. Please edit it and try again.',
    'Descripción no válida. Modifícala e inténtalo de nuevo.',
    'プロンプトが無効です。修正して再試行してください'
  ],
  '服务暂时不可用，请稍后重试': [
    'Service temporarily unavailable. Please try again later.',
    'Servicio no disponible temporalmente. Inténtalo más tarde.',
    'サービスが一時的に利用できません。しばらくしてからお試しください'
  ],
  '生成失败，请稍后重试': [
    'Generation failed. Please try again later.',
    'Error al generar. Inténtalo más tarde.',
    '生成に失敗しました。しばらくしてからお試しください'
  ],
  生成失败: ['Generation failed', 'Error al generar', '生成に失敗しました'],
  '生成超时，请稍后重试': [
    'Generation timed out. Please try again later.',
    'Se agotó el tiempo de generación. Inténtalo más tarde.',
    '生成がタイムアウトしました。しばらくしてからお試しください'
  ],
  音效下载失败: [
    'Failed to download the sound effect',
    'No se pudo descargar el efecto de sonido',
    'サウンドのダウンロードに失敗しました'
  ],
  '仅支持 Windows': ['Windows only', 'Solo compatible con Windows', 'Windows のみ対応'],
  下载失败: ['Download failed', 'Error de descarga', 'ダウンロードに失敗しました']
}

const detect = (): Lang => {
  const l = (typeof navigator !== 'undefined' ? navigator.language : 'en').toLowerCase()
  if (l.startsWith('zh')) return 'zh'
  if (l.startsWith('es')) return 'es'
  if (l.startsWith('ja')) return 'ja'
  return 'en'
}

let current: Lang = detect()

export const defaultLang = (): Lang => detect()
export const setLang = (l: Lang): void => {
  current = l
}

export function t(key: string, vars?: Record<string, string | number>): string {
  if (current !== 'zh' && !TABLE[key]) {
    // “文案（503）”形式的消息：翻译文案部分，状态码原样保留
    const m = /^(.+)（(\d{3})）$/.exec(key)
    if (m && TABLE[m[1]]) return `${t(m[1])} (${m[2]})`
  }
  const text = current === 'zh' ? key : (TABLE[key]?.[INDEX[current]] ?? key)
  return vars ? text.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? m)) : text
}
