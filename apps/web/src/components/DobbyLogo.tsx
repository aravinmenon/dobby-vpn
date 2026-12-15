interface DobbyLogoProps {
  size?: number;
}

export function DobbyLogo({ size = 34 }: DobbyLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#FF6A00" />
      <path
        d="M22.2 9.5L13.5 21.3H19.8L17.8 30.5L26.5 18.7H20.2L22.2 9.5Z"
        fill="#FFF7ED"
      />
    </svg>
  );
}
