// Built-in demo documents. All four are written for this project in the style of
// real notices — they are samples, not real policies or official documents.

export const SAMPLES = [
  {
    id: 'en-notice',
    lang: 'en',
    tag: 'English · City notice',
    title: 'Winter Heating Assistance — city notice',
    blurb: 'A benefits notice written the way most city paperwork is: "pursuant to", "hereby advised", "no later than".',
    text:
      'Pursuant to Section 14.2 of the Municipal Assistance Ordinance, eligible residents are hereby advised that applications for the Winter Heating Assistance Program shall be submitted no later than December 31, 2026. ' +
      'Applicants must provide documentation evidencing household income and shall be required to furnish proof of residence prior to the commencement of the review period. ' +
      'Notwithstanding the foregoing, the Department may, at its sole discretion, terminate or modify the assistance for which the applicant is eligible in the event that the information provided is determined to be inaccurate. ' +
      'Notification of eligibility determination shall be dispatched subsequent to the completion of verification procedures, and applicants are requested to refrain from contacting the office during the period of evaluation. ' +
      'Any individual who submits false or misleading information may be subject to civil penalties and/or have their benefits terminated in accordance with applicable law.',
    translations: null,
  },
  {
    id: 'en-privacy',
    lang: 'en',
    tag: 'English · Privacy policy',
    title: 'Privacy policy — excerpt',
    blurb: 'A typical data-use paragraph: passive voice, nominalisations, "notwithstanding any provision herein".',
    text:
      'Your personal data may be processed and retained by us for the purpose of providing services and may be disclosed to third parties in accordance with the Privacy Protection Act. ' +
      'Notwithstanding any provision herein to the contrary, you shall have the right to request access to, and correction of, your personal information. ' +
      'In the event that you wish to withdraw your consent, you are required to provide written notification prior to the effective date of such termination. ' +
      'We will not disclose your information to third parties for marketing purposes unless you have expressly provided your consent, and you may opt out at any time.',
    translations: null,
  },
  {
    id: 'ko-notice',
    lang: 'ko',
    tag: '한국어 · 주민센터 안내문',
    title: '주민센터 안내문 · 난방비 지원',
    titleEn: 'District office notice — heating bill support',
    blurb: 'Korean administrative notices are full of "~하여 주시기 바랍니다", "~에 해당하는 경우" and Sino-Korean terms. Each sentence includes an English translation.',
    text:
      '귀하의 가구가 난방비 지원 대상에 해당하는 경우, 2026년 12월 31일까지 신청서 및 주민등록등본을 제출하여 주시기 바랍니다. ' +
      '신청인은 소득 증빙서류를 구비하여 동 행정복지센터로 방문하시기 바랍니다. ' +
      '다만, 소득이 기준 중위소득 75%를 초과하는 경우에는 지원이 제외될 수 있으며, 허위로 신고한 사실이 확인될 경우 지원이 금지되어 있습니다. ' +
      '신청 결과는 서류 검토를 완료한 후 별도로 통지되어야 합니다. ' +
      '아울러, 기한 내에 신청하지 않은 경우에는 지원 대상에서 제외되므로 유의하시기 바랍니다.',
    translations: [
      'If your household qualifies for heating bill support, please submit an application and a copy of your resident registration by December 31, 2026.',
      'Applicants should bring proof of income and visit the local administrative welfare center.',
      'However, if your income is above 75% of the standard median income you may be left out — and support is not allowed if a false report is confirmed.',
      'You will be told the result separately after the documents are reviewed.',
      'Also, please note that if you do not apply by the deadline, you will not get support.',
    ],
  },
  {
    id: 'ko-insurance',
    lang: 'ko',
    tag: '한국어 · 보험 약관',
    title: '실손의료보험 약관 발췌',
    titleEn: 'Medical expense insurance — policy wording excerpt',
    blurb: 'Insurance clauses in Korean: nominalisations ("~함/됨"), "~하고자 하는 경우", "~에 대하여는". English translations show what each sentence actually says.',
    text:
      '본 약관에 따른 보장은 보험계약자가 약정한 보험료를 납부한 때로부터 개시되며, 피보험자가 질병 또는 상해로 인하여 입원 또는 통원 치료를 받은 경우에는 약정한 보험금이 지급됩니다. ' +
      '청구인이 보험금을 청구하고자 하는 경우에는 진료비 계산서 및 진단서를 구비하여 회사에 제출하여야 합니다. ' +
      '다만, 고의 또는 중대한 과실로 인하여 발생한 손해에 대하여는 보험금을 지급하지 않을 수 있으며, 보험금 청구권은 치료가 종료된 날로부터 3년이 경과한 경우에는 소멸합니다. ' +
      '회사는 청구 내용을 확인한 후 지급 여부를 결정하여야 하며, 그 결과를 10일 이내에 별도로 통지합니다.',
    translations: [
      'Coverage under these terms starts when the policyholder pays the agreed premium. If the insured person is treated in or out of hospital because of illness or injury, the agreed insurance money is paid.',
      "To claim insurance money, the claimant must prepare the hospital bill and a doctor's certificate and send them to the company.",
      'However, insurance money may not be paid for damage caused on purpose or by gross negligence, and the right to claim insurance money expires 3 years after treatment ends.',
      'The company must check the claim and decide whether to pay, and tell you the result separately within 10 days.',
    ],
  },
];

export function sampleById(id) {
  return SAMPLES.find((s) => s.id === id) || null;
}
