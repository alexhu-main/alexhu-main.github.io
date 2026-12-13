// Native text tracks also work when the homepage is opened directly from disk.
(() => {
  const video = document.querySelector('video.hotline');
  if (!window.VTTCue || !video?.addTextTrack) return;
  const en = video.addTextTrack('subtitles', 'English', 'en');
  const zh = video.addTextTrack('captions', '中文', 'zh');
  const lines = [
    [0, 4.2, 'A user uploads a signed question.', '用户上传手语提问视频。'],
    [6, 12.3, 'How do I pay social insurance contributions here?', '本市社保如何缴纳？'],
    [12.38, 15.85, 'In this city, the minimum contribution base for employee health insurance is 3,832 yuan.', '本市职工医保的最低缴费基数是 3832 元，'],
    [15.85, 20.15, 'For rates and payment methods, contact the local insurance office or check the policy documents.', '具体缴费比例和方式建议咨询当地的医保部门或查阅相关政策文件以获取准确信息。'],
    [25.2, 29.65, 'What documents do I need to apply for an ID card here?', '在本市办理身份证需要准备哪些材料？'],
    [29.73, 33.9, 'To get an ID card here, bring your household registration booklet and proof of residence.', '在本市办理身份证时，需要准备以下材料：本人的户口簿和居住证明。']
  ];
  function addCue(track, start, end, text) {
    // Keep subtitles over the chat panel, clear of the signing avatar on the right.
    const cue = new VTTCue(start, end, text);
    cue.position = 30;
    cue.size = 55;
    track.addCue(cue);
  }
  for (const [start, end, english, chinese] of lines) {
    addCue(en, start, end, english);
    addCue(zh, start, end, chinese);
  }
  en.mode = 'showing';
  zh.mode = 'disabled';
})();
