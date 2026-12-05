import { Link } from 'react-router-dom';

export default function AccountNav({ active }) {
  const links = [
    { key: 'profil', href: '/mon-compte', icon: 'fa-user', label: 'Profil' },
    { key: 'commandes', href: '/mon-compte/commandes', icon: 'fa-bag-shopping', label: 'Commandes' },
    { key: 'retours', href: '/mon-compte/retours', icon: 'fa-rotate-left', label: 'Retours' },
  ];

  return (
    <nav aria-label="Navigation du compte" className="mt-10 flex gap-1 overflow-x-auto border-b border-secondary-shade/10 pb-px">
      {links.map((link) => {
        const className = `flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-xs font-semibold uppercase tracking-[0.1em] transition ${active === link.key ? 'border-primary text-secondary-shade' : 'border-transparent text-grey hover:text-secondary-shade'}`;
        return <Link key={link.key} to={link.href} className={className}><i className={`fa-solid ${link.icon} text-[11px]`} />{link.label}</Link>;
      })}
    </nav>
  );
}
