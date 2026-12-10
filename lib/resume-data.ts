import type { Resume } from "@/lib/resume";

// 공개 이력서(/resume)의 내용. 이 파일을 고쳐 배포하면 페이지에 반영된다.
// 아래는 프로토타입과 같은 더미 데이터이므로 실제 이력으로 바꿔 넣는다.
export const resume: Resume = {
  name: "한서윤",
  role: "백엔드 엔지니어 · 경력 7년",
  summary:
    "차량 데이터 플랫폼에서 하루 3억 2천만 건의 텔레메트리를 처리하는 수집 파이프라인을 설계하고 운영했습니다. 장애를 줄이는 구조와 팀이 읽기 쉬운 코드를 함께 챙깁니다.",
  email: "seoyoon.han@example.com",
  links: [
    { label: "GitHub", url: "https://github.com/seoyoon-han" },
    { label: "기술 블로그", url: "https://seoyoon.example.com" },
    { label: "LinkedIn", url: "https://www.linkedin.com/in/seoyoon-han" },
  ],
  experience: [
    {
      period: "2021.03 – 현재",
      organization: "한빛모빌리티 · 커넥티드카플랫폼팀",
      title: "선임 백엔드 엔지니어",
      highlights: [
        "Kafka 기반 텔레메트리 수집 파이프라인 재설계로 처리 지연 p99를 4.8초에서 0.9초로 단축",
        "OTA 배포 서버의 단계적 롤아웃 도입, 배포 실패로 인한 차량 회수 건수 연 37건 → 3건",
        "주니어 4명 온보딩과 코드 리뷰 가이드 작성",
      ],
    },
    {
      period: "2018.01 – 2021.02",
      organization: "누리페이 · 정산개발파트",
      title: "백엔드 엔지니어",
      highlights: [
        "가맹점 정산 배치를 Spring Batch로 이관해 야간 처리 시간 6시간 → 1시간 40분",
        "정산 불일치 자동 대사 도구 개발, 수작업 확인 주 12시간 절감",
      ],
    },
  ],
  projects: [
    {
      period: "2023.06 – 2024.02",
      name: "차량 이상 징후 실시간 알림",
      role: "설계 리드 · 3인 팀",
      highlights: ["배터리 온도·전압 스트림에서 규칙 기반 이상 탐지, 정비 예약 연계"],
      url: "https://github.com/seoyoon-han/vehicle-anomaly-alert",
    },
    {
      period: "2022.09 – 2022.12",
      name: "사내 장애 회고 템플릿 봇",
      role: "개인 프로젝트",
      highlights: ["Slack 장애 채널 대화를 모아 회고 초안을 만드는 봇, 팀 3곳에서 사용"],
    },
  ],
  skills: [
    { group: "언어·프레임워크", items: ["Kotlin", "Java", "Spring Boot", "Go"] },
    {
      group: "데이터·인프라",
      items: ["Kafka", "PostgreSQL", "Redis", "Kubernetes", "AWS"],
    },
  ],
  education: [
    {
      period: "2011.03 – 2017.02",
      school: "한국공학대학교 컴퓨터공학과",
      degree: "학사",
    },
  ],
  certifications: [
    { date: "2022.11", name: "AWS Certified Solutions Architect – Professional" },
    { date: "2020.12", name: "누리페이 올해의 개선상", detail: "정산 대사 자동화" },
  ],
  updatedAt: "2026.12.08",
};
