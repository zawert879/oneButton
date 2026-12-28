import { FC } from "react";
import { CheckCircleOutlined, WarningOutlined } from "@ant-design/icons";
import usePacksStore from "@/store/packs";

const MAX_NAMES = 20;

const Names: FC<{ label: string; names: string[] }> = ({ label, names }) => names.length > 0 && (
  <div className="mt-1">
    <div className="font-semibold">{label}</div>
    <ul className="m-0 list-disc pl-5">
      {names.slice(0, MAX_NAMES).map(name => <li key={name} className="break-all">{name}</li>)}
      {names.length > MAX_NAMES && <li>и ещё {names.length - MAX_NAMES}</li>}
    </ul>
  </div>
);

export const PackIntegrityNote: FC<{ file: string }> = ({ file }) => {
  const integrity = usePacksStore(state => state.integrity[file]);
  if (!integrity || integrity.total === 0) {
    return null;
  }

  const { missing, damaged, changed } = integrity;
  const problems = [
    missing.length > 0 ? `не хватает файлов: ${missing.length}` : "",
    damaged.length > 0 ? `не читаются: ${damaged.length}` : "",
  ].filter(Boolean).join(", ");
  const summary = (
    <span className={`text-sm ${problems ? "font-semibold text-red-700" : "text-green-700"}`}>
      {problems ? <WarningOutlined className="mr-1" /> : <CheckCircleOutlined className="mr-1" />}
      {problems ? `Пак неполный — ${problems}` : "Все файлы на месте"}
    </span>
  );
  if (!problems && changed.length === 0) {
    return <div>{summary}</div>;
  }

  return (
    <details className="text-sm text-gray-700">
      <summary className="cursor-pointer">{summary}</summary>
      <Names label="Не хватает" names={missing} />
      <Names label="Не читаются" names={damaged} />
      <Names label="Автор заменил после записи контрольных сумм, играть можно" names={changed} />
    </details>
  );
};
