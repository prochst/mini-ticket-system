import { Knex } from 'knex';

type SeedUser = {
  id: string;
  name: string;
  organizationId: string;
  teammateId: string;
  teammateName: string;
};

type TicketTemplate = {
  title: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'critical';
  assignee: 'none' | 'self' | 'teammate';
};

const USERS: SeedUser[] = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    name: 'Alice Johnson',
    organizationId: 'a0000000-0000-0000-0000-000000000001',
    teammateId: '00000000-0000-0000-0000-000000000002',
    teammateName: 'Bob Smith',
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    name: 'Bob Smith',
    organizationId: 'a0000000-0000-0000-0000-000000000001',
    teammateId: '00000000-0000-0000-0000-000000000001',
    teammateName: 'Alice Johnson',
  },
  {
    id: '00000000-0000-0000-0000-000000000003',
    name: 'Charlie Brown',
    organizationId: 'b0000000-0000-0000-0000-000000000002',
    teammateId: '00000000-0000-0000-0000-000000000004',
    teammateName: 'Diana Prince',
  },
  {
    id: '00000000-0000-0000-0000-000000000004',
    name: 'Diana Prince',
    organizationId: 'b0000000-0000-0000-0000-000000000002',
    teammateId: '00000000-0000-0000-0000-000000000003',
    teammateName: 'Charlie Brown',
  },
];

const USER_TICKET_TEMPLATES: Record<string, TicketTemplate[]> = {
  '00000000-0000-0000-0000-000000000001': [
    {
      title: 'Alice: Nelze se pripojit k firemni VPN z domova',
      description:
        'Alice se rano nepripoji do VPN, klient po overeni udaju konci timeoutem a CRM je mimo firmu nedostupne.',
      status: 'open',
      priority: 'high',
      assignee: 'none',
    },
    {
      title: 'Alice: Notebook je po aktualizaci vyrazne pomalejsi',
      description:
        'Po poslednim update Windows startuje notebook nekolik minut a aplikace Teams i Excel se sekaji pri bezne praci.',
      status: 'in_progress',
      priority: 'medium',
      assignee: 'self',
    },
    {
      title: 'Alice: Nefunguje tisk smluv na recepcni tiskarne',
      description:
        'PDF dokumenty zustavaji ve fronte a na sitove tiskarne v recepci se vubec nezacnou zpracovavat.',
      status: 'resolved',
      priority: 'low',
      assignee: 'teammate',
    },
    {
      title: 'Alice: Chybi pristup do sdilene slozky finance',
      description:
        'Po zmene role Alice neotevre sdilenou slozku finance a potrebuje znovu nastavit prava kvuli uzaverce.',
      status: 'closed',
      priority: 'critical',
      assignee: 'teammate',
    },
    {
      title: 'Alice: Outlook nesynchronizuje novou postu ani kalendar',
      description:
        'Desktopovy Outlook zobrazuje stare zpravy a zasedacky se nepropisuji, zatimco webovy klient funguje normalne.',
      status: 'open',
      priority: 'medium',
      assignee: 'self',
    },
  ],
  '00000000-0000-0000-0000-000000000002': [
    {
      title: 'Bob: Pri videohovorech vypadava firemni headset',
      description:
        'USB headset se po nekolika minutach odpoji a v Teams neni slyset mikrofon ani vystup, hlavne pri porade s klientem.',
      status: 'open',
      priority: 'high',
      assignee: 'none',
    },
    {
      title: 'Bob: Druhy monitor se po dockovani neprobere',
      description:
        'Po pripojeni notebooku k dokovaci stanici zustava externi monitor bez signalu a je nutny opakovany restart.',
      status: 'in_progress',
      priority: 'medium',
      assignee: 'self',
    },
    {
      title: 'Bob: Nelze tisknout etikety ze skladove aplikace',
      description:
        'Aplikace potvrdi tisk, ale stitkova tiskarna nic nevytiskne a fronta se po chvili sama zrusi.',
      status: 'resolved',
      priority: 'low',
      assignee: 'teammate',
    },
    {
      title: 'Bob: Obnoveni pristupu do CRM exportu',
      description:
        'Po uprave opravneni Bob nevidi exporty v CRM a potrebuje pristup obnovit pred tydennim reportingem vedeni.',
      status: 'closed',
      priority: 'critical',
      assignee: 'teammate',
    },
    {
      title: 'Bob: OneDrive neuploaduje nove soubory',
      description:
        'Synchronizacni klient hlasi konflikt a zmeny ve slozce projekty se neodesilaji do firemniho cloudu.',
      status: 'open',
      priority: 'medium',
      assignee: 'self',
    },
  ],
  '00000000-0000-0000-0000-000000000003': [
    {
      title: 'Charlie: Nelze se prihlasit do firemni Wi-Fi v zasedacce',
      description:
        'Notebook v zasedaci mistnosti odmitne podnikovy certifikat a Charlie se nepripoji na internetwork pro prezentaci.',
      status: 'open',
      priority: 'high',
      assignee: 'none',
    },
    {
      title: 'Charlie: SAP klient pada pri otevirani reportu',
      description:
        'Po otevreni reportu za minuly mesic se SAP klient zavre bez chyby a je potreba zjistit, zda nejde o lokalni profil.',
      status: 'in_progress',
      priority: 'medium',
      assignee: 'self',
    },
    {
      title: 'Charlie: Tiskarna na patre netiskne barevne dokumenty',
      description:
        'Uzivatel vybere barevny tisk, ale zarizeni vytiskne pouze cernobilou verzi nebo ukol odmitne bez hlaseni.',
      status: 'resolved',
      priority: 'low',
      assignee: 'teammate',
    },
    {
      title: 'Charlie: Obnoveni pristupu do slozky personalistika',
      description:
        'Po reorganizaci tymu Charlie prisel o pristup do sdilene slozky personalistika a potrebuje ji pro onboarding.',
      status: 'closed',
      priority: 'critical',
      assignee: 'teammate',
    },
    {
      title: 'Charlie: Mobilni Outlook neposila push notifikace',
      description:
        'Na firemnim telefonu se nove e-maily ukazi az po manualnim otevreni aplikace, coz zpusobuje zpozdeni reakci.',
      status: 'open',
      priority: 'medium',
      assignee: 'self',
    },
  ],
  '00000000-0000-0000-0000-000000000004': [
    {
      title: 'Diana: Nelze se pripojit do intranetu pres firemni proxy',
      description:
        'Prohlizec po prihlaseni vraci chybu 407 a interni helpdesk portal se z domaci site nacte jen obcas.',
      status: 'open',
      priority: 'high',
      assignee: 'none',
    },
    {
      title: 'Diana: Teams zamrza pri sdileni obrazovky',
      description:
        'Pri sdileni prezentace se aplikace Teams na nekolik sekund zastavi a ostatni vidi jen cernou obrazovku.',
      status: 'in_progress',
      priority: 'medium',
      assignee: 'self',
    },
    {
      title: 'Diana: Sitova tiskarna na pobocce nebere PDF objednavky',
      description:
        'Male PDF objednavky se vytisknou, ale vetsi soubory konci chybou ve fronte a je potreba upravit ovladac.',
      status: 'resolved',
      priority: 'low',
      assignee: 'teammate',
    },
    {
      title: 'Diana: Chybejici pristup do sdilene slozky marketing',
      description:
        'Po presunu pod jinou organizacni jednotku Diana nevidi marketingove sablony a potrebuje pristup kvuli kampani.',
      status: 'closed',
      priority: 'critical',
      assignee: 'teammate',
    },
    {
      title: 'Diana: Webmail odhlasuje uzivatele po nekolika minutach',
      description:
        'Relace ve webmailu predcasne expiruje a po kazdem obnoveni stranky je nutne znovu zadat MFA overeni.',
      status: 'open',
      priority: 'medium',
      assignee: 'self',
    },
  ],
};

const BASE_CREATED_AT = new Date('2026-03-30T08:00:00.000Z');

function makeTicketId(index: number): string {
  return `10000000-0000-0000-0000-${String(index).padStart(12, '0')}`;
}

function resolveAssignee(user: SeedUser, assignee: TicketTemplate['assignee']): string | null {
  if (assignee === 'self') {
    return user.id;
  }

  if (assignee === 'teammate') {
    return user.teammateId;
  }

  return null;
}

function createTicketTimestamps(userIndex: number, templateIndex: number, status: TicketTemplate['status']) {
  const createdAt = new Date(BASE_CREATED_AT);
  createdAt.setUTCDate(BASE_CREATED_AT.getUTCDate() + userIndex);
  createdAt.setUTCHours(BASE_CREATED_AT.getUTCHours() + templateIndex * 2);

  const updatedAt = new Date(createdAt);

  if (status === 'in_progress') {
    updatedAt.setUTCDate(updatedAt.getUTCDate() + 1);
    updatedAt.setUTCHours(updatedAt.getUTCHours() + 3);
  }

  if (status === 'resolved') {
    updatedAt.setUTCDate(updatedAt.getUTCDate() + 2);
    updatedAt.setUTCHours(updatedAt.getUTCHours() + 1);
  }

  if (status === 'closed') {
    updatedAt.setUTCDate(updatedAt.getUTCDate() + 3);
    updatedAt.setUTCHours(updatedAt.getUTCHours() + 2);
  }

  return { createdAt, updatedAt };
}

export async function seed(knex: Knex): Promise<void> {
  await knex('tickets').del();

  const tickets = USERS.flatMap((user, userIndex) =>
    USER_TICKET_TEMPLATES[user.id].map((template, templateIndex) => {
      const timestamps = createTicketTimestamps(userIndex, templateIndex, template.status);

      return {
        id: makeTicketId(userIndex * USER_TICKET_TEMPLATES[user.id].length + templateIndex + 1),
        title: template.title,
        description: `${template.description} Zadavatel: ${user.name}. Pokud je treba spoluprace, kontaktni osoba je ${user.teammateName}.`,
        status: template.status,
        priority: template.priority,
        organization_id: user.organizationId,
        created_by_id: user.id,
        assigned_to_id: resolveAssignee(user, template.assignee),
        created_at: timestamps.createdAt,
        updated_at: timestamps.updatedAt,
      };
    })
  );

  await knex('tickets').insert(tickets);
}