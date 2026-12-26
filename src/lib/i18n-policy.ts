import type { Messages } from './i18n-types';

export const policyMessages: Messages = {
  "你允许定位后，首页会在本机用一次位置数据匹配最近的已建模城市。本站不保存或发送原始坐标。拒绝定位时，首页会显示上次到访的城市，没有记录时显示南京。你也可以手动选城。浏览器会在本机保留到访城市列表。加载场景资源和统计访问次数时会发送城市标识。只有你发布愿望时，才会按以下规则确定放灯城市。": {
    "zh-TW": "你允許定位後，首頁會在本機用一次位置資料比對最近的已建模城市。本站不會儲存或傳送原始座標。拒絕定位時，首頁會顯示上次到訪的城市，沒有紀錄時顯示南京。你也可以手動選擇城市。瀏覽器會在本機保留到訪城市清單。載入場景資源和統計造訪次數時會傳送城市識別碼。只有你發布願望時，才會依照以下規則決定放燈的城市。",
    "en": "With your permission, the home page checks your location once on your device to find the nearest city with a 3D model. We never store or send your coordinates. If you decline, you’ll see the last city you visited, or Nanjing if you have no history. You can also choose a city yourself. Your browser keeps a list of visited cities on this device. Requests to load scenes and count visits include the city ID. The rules below determine where your lantern appears only when you post a wish.",
    "ja": "位置情報の利用を許可すると、ホーム画面では一度だけ位置情報を取得し、この端末内で最も近い3Dモデルのある都市を探します。当サイトは取得した座標を保存・送信しません。許可しない場合は前回訪れた都市を、履歴がなければ南京を表示します。都市は手動でも選べます。訪れた都市の一覧はこの端末のブラウザに保存されます。シーンの読み込みと訪問回数の集計のために都市IDを送信します。以下のルールで灯りを飛ばす都市を決めるのは、願いを投稿するときだけです。"
  },
  '隐私说明 · MVP 草稿 · 更新于 2026 年 10 月 12 日': {
    'zh-TW': '隱私說明 · MVP 草稿 · 更新於 2026 年 10 月 12 日',
    en: 'Privacy notice · MVP draft · Updated October 12, 2026',
    ja: 'プライバシーについて · MVP 草案 · 2026年10月12日更新',
  },
  '清理浏览器数据、更换设备或丢失会话后，没有绑定邮箱的身份可能无法恢复。你可以自愿验证邮箱，用于登录与找回身份。验证邮箱不会自动订阅提醒，也不会仅凭填写相同邮箱就转移内容归属。': {
    'zh-TW': '清除瀏覽器資料、更換裝置或遺失工作階段後，未綁定信箱的身分可能無法恢復。你可以自願驗證信箱，用於登入與找回身分。驗證信箱不會自動訂閱提醒，也不會僅憑填寫相同信箱就轉移內容歸屬。',
    en: 'An identity without a linked email may be lost if you clear browser data, switch devices or lose your session. You can optionally verify an email for sign-in and recovery. Verification does not subscribe you to alerts or transfer content just because the same address is entered.',
    ja: 'ブラウザデータの消去、端末の変更、セッションの喪失により、メール未連携のアカウントは復元できなくなる場合があります。メール認証は任意で、ログインと復元に使います。認証だけで通知が有効になったり、同じアドレスの入力だけで投稿の所有権が移ったりすることはありません。',
  },
  '站内交流，邮箱只作提醒': {
    'zh-TW': '站內交流，信箱只作提醒', en: 'Conversations stay here; email is for alerts', ja: '交流はサイト内で、メールは通知に',
  },
  '愿望详情中的文字回应经审核通过后公开展示。回应者可以撤回自己的内容，愿望作者可以关闭新回应。站内交流不要求双方交换邮箱。请勿在正文中填写私人联系方式。': {
    'zh-TW': '願望詳情中的文字回應經審核通過後公開展示。回應者可以撤回自己的內容，願望作者可以關閉新回應。站內交流不要求雙方交換信箱。請勿在內文中填寫私人聯絡方式。',
    en: 'Text responses on a wish become public after approval. Responders can withdraw their own content, and wish authors can close new responses. You do not need to exchange email addresses. Please keep private contact details out of your posts.',
    ja: '願いへの文章による返信は、承認後に公開されます。返信者は自分の投稿を取り下げられ、願いの投稿者は新しい返信を停止できます。メールアドレスの交換は不要です。本文には個人の連絡先を書かないでください。',
  },
  '新回应会显示在「我的灯」。邮件提醒默认关闭，只在你主动开启并验证邮箱后发送。提醒邮件仅包含通知和站内链接，不附带回应正文或交流对象的邮箱，也不会把对方设为邮件回复收件人。': {
    'zh-TW': '新回應會顯示在「我的燈」。郵件提醒預設關閉，只在你主動開啟並驗證信箱後傳送。提醒郵件僅包含通知和站內連結，不附帶回應內文或交流對象的信箱，也不會把對方設為郵件回覆收件人。',
    en: 'New responses appear in My lanterns. Email alerts are off by default and require your opt-in and a verified address. Alert emails contain only a notice and an on-site link, without response text, the participants’ email addresses or a participant’s Reply-To address.',
    ja: '新しい返信は「自分の灯」に表示されます。メール通知は初期状態で無効で、本人による有効化とメール認証後に送られます。通知には案内とサイト内リンクだけが含まれ、返信本文、参加者のメールアドレス、参加者宛ての Reply-To は含まれません。',
  },
  '你可以随时关闭邮件提醒。发送前会重新检查偏好及内容状态；已交给邮件服务的邮件无法撤回。旧版联系方式转达已停用，旧联系授权不会自动转为新提醒订阅。': {
    'zh-TW': '你可以隨時關閉郵件提醒。傳送前會重新檢查偏好及內容狀態；已交給郵件服務的郵件無法撤回。舊版聯絡方式轉達已停用，舊聯絡授權不會自動轉為新提醒訂閱。',
    en: 'You can turn email alerts off at any time. Preferences and content status are checked again before sending; emails already handed to the mail service cannot be recalled. Contact forwarding has been retired, and previous contact permissions do not become alert subscriptions.',
    ja: 'メール通知はいつでも停止できます。送信前に設定と投稿状態を再確認しますが、メールサービスに渡したメールは取り消せません。従来の連絡先転送は廃止され、過去の連絡許可が通知の購読に引き継がれることはありません。',
  },
  '审核如何使用内容': {
    'zh-TW': '審核如何使用內容', en: 'How content is used for moderation', ja: '審査での投稿内容の利用',
  },
  '愿望和回应先在本站进行规则检查。启用 DeepSeek 机审时，通过初筛的正文和自填的公开昵称会发送给 DeepSeek 审核。本站不会附加账号邮箱、IP 地址或用户编号。请勿将私人信息写入正文或昵称。授权审核人员可查看待审内容、举报和申诉。': {
    'zh-TW': '願望與回應先在本站進行規則檢查。啟用 DeepSeek 機審時，通過初篩的內文和自填的公開暱稱會傳送給 DeepSeek 審核。本站不會附加帳號信箱、IP 位址或使用者編號。請勿在內文或暱稱中填寫私人資訊。授權審核人員可查看待審內容、檢舉與申訴。',
    en: 'We check wishes and replies locally first. When DeepSeek moderation is enabled, we send the text and any public nickname you provided to DeepSeek for review if the local checks pass. We do not attach your account email, IP address or user ID. Keep personal information out of both fields. Authorized moderators can review pending content, reports and appeals.',
    ja: '願いと返信はまずサイト内で確認します。DeepSeek の自動審査が有効な場合、事前確認を通過した本文とご自身で入力した公開ニックネームを DeepSeek に送ります。アカウントのメールアドレス、IP アドレス、ユーザー ID は添えません。本文やニックネームに個人情報を書かないでください。権限のある担当者は審査待ちの投稿、通報、異議申し立てを確認できます。',
  },
  '机审可能误判。结果不确定、服务未配置或调用失败时，内容进入人工复核。审核记录用于处理举报和申诉；实际使用的服务商、处理地域及保留期限需在正式上线前明确告知。': {
    'zh-TW': '機審可能誤判。結果不確定、服務未設定或呼叫失敗時，內容進入人工複核。審核記錄用於處理檢舉和申訴；實際使用的服務商、處理地區及保留期限需在正式上線前明確告知。',
    en: 'Automated moderation can make mistakes. Uncertain results, missing configuration or service failures send content to human review. Moderation records support reports and appeals. The actual providers, processing regions and retention periods must be disclosed before launch.',
    ja: '自動審査は誤判定する場合があります。結果が不明確な場合、サービス未設定時、通信失敗時は人による確認に回ります。審査記録は通報と異議申し立ての対応に使われます。利用する事業者、処理地域、保存期間は正式公開前に明示する必要があります。',
  },
  '你可以在「我的灯」中修改或撤回愿望、撤回自己的回应，调整回应及提醒设置。修改公开愿望后会重新审核，原放飞地区不变。撤回会停止本站公开展示，但无法删除他人保存的截图或外部缓存。': {
    'zh-TW': '你可以在「我的燈」中修改或撤回願望、撤回自己的回應，調整回應及提醒設定。修改公開願望後會重新審核，原放飛地區不變。撤回會停止本站公開展示，但無法刪除他人保存的截圖或外部快取。',
    en: 'My lanterns lets you manage your wishes and responses, withdraw content and adjust response and alert settings. Editing a public wish sends it for review again without changing its original region. Withdrawal removes it from public display here, but cannot delete other people’s screenshots or external caches.',
    ja: '「自分の灯」で願いや返信を管理・取り下げ、返信と通知の設定を変更できます。公開済みの願いを編集すると再審査されますが、最初の地域は変わりません。取り下げるとサイトでの公開は停止しますが、他の人のスクリーンショットや外部キャッシュは削除できません。',
  },
  '系统先做自动检查，待复核内容交给管理员处理。机审未配置、出错或判断不确定时，不会自动公开。愿望和回应均适用审核规则；不因想法小众或被人反对而认定违规。': {
    'zh-TW': '系統先做自動檢查，待複核內容交給管理員處理。機審未設定、出錯或判斷不確定時，不會自動公開。願望和回應均適用審核規則；不因想法小眾或被人反對而認定違規。',
    en: 'Automatic checks run first, with review cases passed to moderators. Missing configuration, errors or uncertain results never cause automatic publication. The same rules apply to wishes and responses; an unpopular idea or disagreement is not itself a violation.',
    ja: 'まず自動確認を行い、確認が必要な投稿は管理者に回します。未設定、エラー、不確かな結果によって自動公開されることはありません。願いと返信には同じルールが適用され、少数派の考えや反対意見があること自体は違反ではありません。',
  },
  '打开愿望后，可以留下文字建议并继续回复。回应经过审核后公开；作者可以标记有帮助的回应。请勿发送推销、骚扰、欺诈或索取敏感信息的内容。': {
    'zh-TW': '打開願望後，可以留下文字建議並繼續回覆。回應經過審核後公開；作者可以標記有幫助的回應。請勿傳送推銷、騷擾、欺詐或索取敏感資訊的內容。',
    en: 'Open a wish to leave a written suggestion and continue the conversation. Responses become public after moderation, and authors can mark helpful ones. Do not post sales pitches, harassment, scams or requests for sensitive information.',
    ja: '願いを開くと、文章で提案したり返信を続けたりできます。返信は審査後に公開され、投稿者は役立った返信をマークできます。勧誘、嫌がらせ、詐欺、機密情報を求める内容は投稿しないでください。',
  },
  '作者可以随时关闭新回应。没有收到回复也请尊重对方的选择。交流留在站内，邮箱仅用于身份验证和自愿订阅的提醒，不会转交给交流对象。': {
    'zh-TW': '作者可以隨時關閉新回應。沒有收到回覆也請尊重對方的選擇。交流留在站內，信箱僅用於身分驗證和自願訂閱的提醒，不會轉交給交流對象。',
    en: 'Authors can close new responses at any time. Please respect their choice if they do not reply. Conversations stay on the platform; email is used only for authentication and optional alerts, and is not passed to the other participant.',
    ja: '投稿者はいつでも新しい返信を停止できます。返事がない場合も相手の選択を尊重してください。交流はサイト内で行い、メールは本人確認と任意の通知にのみ使われ、相手には渡されません。',
  },
  '违反规则的内容可能被拒绝或下架，并显示处理原因。你可以从「我的灯」对自己的愿望或回应提出申诉，由管理员复核。踩和举报数量不直接决定下架，审核会依据具体内容和规则。': {
    'zh-TW': '違反規則的內容可能被拒絕或下架，並顯示處理原因。你可以從「我的燈」對自己的願望或回應提出申訴，由管理員複核。踩和檢舉數量不直接決定下架，審核會依據具體內容和規則。',
    en: 'Content that violates the rules may be rejected or removed, with a reason shown. You can appeal decisions about your wishes or responses from My lanterns for moderator review. Downvotes and report counts do not automatically remove content; decisions depend on the content and rules.',
    ja: 'ルール違反の投稿は理由を示したうえで却下・削除される場合があります。「自分の灯」から自分の願いや返信について異議を申し立て、管理者の再確認を受けられます。低評価や通報の数だけで削除は決まらず、内容とルールに基づいて判断します。',
  },
  "我们按天匿名统计页面浏览、城市访问和放飞次数。为改善 3D 城市的加载速度，我们还统计首帧耗时区间、失败原因和重试情况。如果可信服务提供网络出口地区，这些加载数据会按大致地区汇总。统计请求不带 Cookie，计数表不保存 IP、账号、设备标识或浏览顺序。浏览器会在本机记下上次统计访客的日期，用于估算每天的访客数。这个日期不会上传。": {"zh-TW": "我們按天匿名統計頁面瀏覽、城市造訪與放飛次數。為改善 3D 城市的載入速度，我們也統計首幀耗時區間、失敗原因和重試情況。如果可信服務提供網路出口地區，這些載入資料會按大致地區彙整。統計請求不帶 Cookie，計數表不儲存 IP、帳號、裝置識別碼或瀏覽順序。瀏覽器會在本機記下上次統計訪客的日期，用於估算每天的訪客數。這個日期不會上傳。", "en": "We count page views, city visits and lantern releases anonymously each day. To improve 3D loading, we also count time ranges for the first frame, types of failure and visits with retries. When a trusted service provides a network region, we group loading statistics by broad region. These requests send no cookies. The counters store no IP addresses, accounts, device IDs or browsing order. To estimate daily visitors, your browser keeps the date it was last counted on your device. That date is never uploaded.", "ja": "ページの閲覧、都市の訪問、灯りを飛ばした回数を日別に匿名で集計します。3D都市の読み込みを改善するため、初回描画までの時間帯別の件数、失敗の種類、再試行の有無も集計します。信頼できるサービスから接続地域が提供される場合は、大まかな地域別に読み込みの統計をまとめます。集計リクエストで Cookie は送信せず、集計表に IP アドレス、アカウント、端末識別子、閲覧順は保存しません。日ごとの訪問者数の推定用に、最後に計測した日付を端末に記録します。この日付は送信されません。"},
  "隐私说明 · MVP 草稿 · 更新于 2026 年 12 月 25 日": { 'zh-TW': "隱私說明 · MVP 草稿 · 更新於 2026 年 12 月 25 日", en: "Privacy notice · MVP draft · Updated December 25, 2026", ja: "プライバシーについて · MVP 草案 · 2026年12月25日更新" },
};
