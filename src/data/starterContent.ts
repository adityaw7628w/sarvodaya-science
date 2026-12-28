import { ChapterContent, Grade, SubjectName } from "../types";

export function getStarterChapterContent(
  grade: Grade,
  subject: SubjectName,
  chapter: string
): ChapterContent {
  const isHindi = subject === "Hindi";

  if (isHindi) {
    return {
      videos: [
        {
          title: `${chapter} — सारांश, मुख्य भाव एवं प्रश्नोत्तर`,
          yt: "",
        },
      ],
      notes: [],
      noteBlocks: [
        {
          kind: "section",
          title: "1. पाठ / विषय का मुख्य उद्देश्य:",
          body: `${grade} हिंदी — "${chapter}" से CBSE बोर्ड परीक्षा में भावार्थ, मुख्य संदेश, पात्र-परिचय एवं व्याकरण आधारित प्रश्न पूछे जाते हैं।`,
          items: [
            { label: "महत्वपूर्ण बिंदु", text: "कवि/लेखक का नाम, रचना का मूल भाव और केंद्रीय संदेश अवश्य याद रखें।" },
            { label: "भाषा-शैली", text: "तत्सम-तद्भव शब्दावली, मुहावरे, रस और प्रमुख अलंकारों (उपमा, रूपक, अनुप्रास) का अभ्यास करें।" },
            { label: "त्वरित AI नोट्स", text: "नीचे 'Generate AI Revision Notes' बटन दबाकर इस पाठ के विस्तृत बिंदुवार नोट्स तुरंत तैयार करें।" },
          ],
        },
        { kind: "signature", text: "— Sarvodya Science Academy · Rahul Bhaiya" },
      ],
      mcqs: [
        {
          type: "normal",
          yearTag: "CBSE Pattern",
          q: `"${chapter}" के अध्ययन में बोर्ड परीक्षा के लिए सबसे आवश्यक क्या है?`,
          options: [
            "मूल भाव, रचनाकार का नाम और पाठ के मुख्य संदेश की समझ",
            "केवल पाठ संख्या याद करना",
            "व्याकरण और शब्दावली को छोड़ देना",
            "बिना समझे रटना",
          ],
          ans: 0,
          sol: "CBSE परीक्षा में पात्र-परिचय, केंद्रीय भाव, शब्दार्थ और अभिव्यक्ति कौशल पर मुख्य प्रश्न पूछे जाते हैं।",
        },
        {
          type: "assertion",
          yearTag: "NCERT Competency",
          q: `अभिकथन (A): "${chapter}" से मूल्यपरक और दक्षता-आधारित प्रश्न पूछे जाते हैं।\nकारण (R): NCERT पाठों का उद्देश्य भाषा कौशल के साथ जीवन-मूल्यों का विकास करना है।`,
          options: [
            "A और R दोनों सत्य हैं और R, A की सही व्याख्या करता है",
            "A और R दोनों सत्य हैं, पर R सही व्याख्या नहीं है",
            "A सत्य है, R असत्य है",
            "A असत्य है, R सत्य है",
          ],
          ans: 0,
          sol: "सही उत्तर A है क्योंकि दोनों कथन सत्य और तार्किक रूप से जुड़े हैं।",
        },
      ],
    };
  }

  return {
    videos: [
      {
        title: `Lecture 1: ${chapter} — Complete Concept & Board PYQs`,
        yt: "",
      },
    ],
    notes: [],
    noteBlocks: [
      {
        kind: "section",
        title: "1. Exam Focus & High-Yield Strategy:",
        body: `This ${grade} ${subject} chapter ("${chapter}") is structured strictly as per the latest CBSE NCERT curriculum.`,
        items: [
          {
            label: "Core Mastery",
            text:
              subject === "Mathematics"
                ? "Memorise every theorem statement, standard formula, and NCERT solved example step."
                : subject === "English"
                  ? "Focus on central theme, character traits, poetic devices, and exact textual keywords."
                  : subject === "Social Science"
                    ? "Track key dates, movements, geographical regions, constitutional articles, and map points."
                    : "Revise NCERT definitions, labelled diagrams, activities, and numerical formulas.",
          },
          {
            label: "Competency Focus",
            text: "Practice Assertion-Reason and Case-Based questions directly using the AI MCQ & PYQ Generator.",
          },
          {
            label: "Instant Detailed Notes",
            text: "Click 'Generate AI Revision Notes' below to create tailored bullet notes for this exact chapter.",
          },
        ],
      },
      { kind: "signature", text: "— Curated for Sarvodya Science Academy · Rahul Bhaiya" },
    ],
    mcqs: [
      {
        type: "normal",
        yearTag: "CBSE Pattern",
        q: `While preparing "${chapter}" (${grade} ${subject}) for CBSE exams, which approach scores the highest marks?`,
        options: [
          "Mastering NCERT core concepts, keywords, and solved examples with PYQ practice",
          "Skipping textbook activities and summaries",
          "Reading only headings before the exam",
          "Avoiding assertion-reason and case-based questions",
        ],
        ans: 0,
        sol: "CBSE board papers are tightly anchored to NCERT text, examples, and competency-based reasoning.",
      },
      {
        type: "assertion",
        yearTag: "NCERT Competency",
        q: `Assertion (A): Case-based and competency questions carry significant weightage in ${grade} ${subject}.\nReason (R): They test conceptual understanding and real-life application beyond rote memorisation.`,
        options: [
          "Both A and R are true and R explains A",
          "Both A and R are true but R does not explain A",
          "A is true, R is false",
          "A is false, R is true",
        ],
        ans: 0,
        sol: "Applying textbook concepts to passages, graphs, or scenarios is central to the latest CBSE assessment pattern.",
      },
    ],
  };
}
