type Props = {
  compact?: boolean;
};

function Divider({ compact = false }: Readonly<Props>) {
  return (
    <hr
      className={`${compact ? 'my-4' : 'my-8'} h-px w-full border-0 bg-linear-to-r from-transparent via-orange-300/80 to-transparent`}
    />
  );
}

export default Divider;
