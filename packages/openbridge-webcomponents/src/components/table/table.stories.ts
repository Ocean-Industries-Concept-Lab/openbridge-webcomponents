import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {
  ObcTable,
  ObcTableCellData,
  ObcTableExpandToggleEvent,
  ObcTableRow,
  ObcTableCellType,
  ObcTableCellTypography,
} from './table.js';
import './table.js';
import {html} from 'lit';
import '../../icons/icon-placeholder.js';
import '../../icons/icon-acdc-converter.js';
import '../../icons/icon-ship-carferry.js';
import {widthDecorator} from '../../storybook-util.js';
import {CheckboxStatus} from '../checkbox/checkbox.js';
import {TagColor} from '../tag/tag.js';

const meta: Meta<typeof ObcTable> = {
  title: 'UI Components/Tables/Table',
  tags: ['6.0', 'beta'],
  component: 'obc-table',
  decorators: [widthDecorator],
  argTypes: {
    width: {
      control: {type: 'range', min: 100, max: 1000, step: 50},
    },
  },
  args: {
    width: 700,
    data: [
      {
        id: '0',
        name: {
          type: ObcTableCellType.Regular,
          title: 'Doe',
          text: html`John`,
        },
        age: {type: ObcTableCellType.Regular, text: '30'},
        icon: {
          type: ObcTableCellType.Regular,
          icon: html`<obi-placeholder></obi-placeholder>`,
        },
        city: {type: ObcTableCellType.Regular, text: 'New York'},
      },
      {
        id: '1',
        name: {type: ObcTableCellType.Regular, title: 'Smith', text: 'Jane'},
        age: {type: ObcTableCellType.Regular, text: '25'},
        icon: {
          type: ObcTableCellType.Regular,
          icon: html`<obi-placeholder></obi-placeholder>`,
        },
        city: {type: ObcTableCellType.Regular, text: 'Los Angeles'},
      },
      {
        id: '2',
        name: {type: ObcTableCellType.Regular, title: 'Johnson', text: 'Mike'},
        age: {type: ObcTableCellType.Regular, text: '35'},
        icon: {
          type: ObcTableCellType.Regular,
          icon: html`<obi-placeholder></obi-placeholder>`,
        },
        city: {type: ObcTableCellType.Regular, text: 'Chicago'},
      },
      {
        id: '3',
        name: {
          type: ObcTableCellType.Regular,
          title: 'Williams',
          text: 'Sarah',
        },
        age: {type: ObcTableCellType.Regular, text: '32'},
        icon: {
          type: ObcTableCellType.Regular,
          icon: html`<obi-placeholder></obi-placeholder>`,
        },
        city: {type: ObcTableCellType.Regular, text: 'Miami'},
      },
      {
        selected: true,
        id: '4',
        name: {type: ObcTableCellType.Regular, title: 'Brown', text: 'David'},
        age: {type: ObcTableCellType.Regular, text: '38'},
        icon: {
          type: ObcTableCellType.Regular,
          icon: html`<obi-placeholder></obi-placeholder>`,
        },
        city: {type: ObcTableCellType.Regular, text: 'Houston'},
      },
    ],
    columns: [
      {
        label: 'Name',
        key: 'name',
        sortable: true,
        sortDirection: 'asc',
        compareFunction: (a, b) => a.title!.localeCompare(b.title!),
      },
      {
        label: 'Age',
        key: 'age',
        sortable: true,
        compareFunction: (a, b) => a.text!.localeCompare(b.text!),
      },
      {label: 'Icon', key: 'icon', dividerRight: true},
      {
        label: 'Rendered content',
        key: 'city',
        renderHeaderIcon: () => html`<obi-placeholder></obi-placeholder>`,
        renderCell: (
          value: ObcTableCellData,
          row: ObcTableRow,
          rowId: string
        ) => {
          let icon = html`<obi-placeholder></obi-placeholder>`;
          if (rowId === '0') {
            icon = html`<obi-placeholder></obi-placeholder>`;
          } else if (rowId === '1') {
            icon = html`<obi-acdc-converter></obi-acdc-converter>`;
          } else if (rowId === '2') {
            icon = html`<obi-ship-carferry></obi-ship-carferry>`;
          }
          return html`${icon}`;
        },
      },
    ],
  },
} satisfies Meta<ObcTable>;

export default meta;
type Story = StoryObj<ObcTable>;

const playgroundColumns = [
  {
    label: 'Label',
    key: 'label',
    sortable: true,
    sortDirection: 'none' as const,
    compareFunction: (a: ObcTableCellData, b: ObcTableCellData) =>
      (a.text ?? '').localeCompare(b.text ?? ''),
  },
];

const playgroundData: ObcTableRow[] = [
  {
    id: '0',
    label: {type: ObcTableCellType.Regular, text: 'Table item'},
  },
  {
    id: '1',
    label: {type: ObcTableCellType.Regular, text: 'Table item'},
  },
  {
    id: '2',
    label: {type: ObcTableCellType.Regular, text: 'Table item'},
  },
  {
    id: '3',
    label: {type: ObcTableCellType.Regular, text: 'Table item'},
  },
  {
    id: '4',
    label: {type: ObcTableCellType.Regular, text: 'Table item'},
  },
  {
    id: '5',
    label: {type: ObcTableCellType.Regular, text: 'Table item'},
  },
  {
    id: '6',
    label: {type: ObcTableCellType.Regular, text: 'Table item'},
  },
];

const renderTable = (args: ObcTable & {height?: number}) => {
  const tableStyle =
    typeof args.height === 'number' ? `height: ${args.height}px;` : '';
  return html`<obc-table
    style=${tableStyle}
    .data=${args.data}
    .columns=${args.columns}
    .rowDivider=${args.rowDivider}
    .narrowHeader=${args.narrowHeader}
    .showHeader=${args.showHeader}
    .striped=${args.striped}
    .selectable=${args.selectable}
    .defaultSelectedRowIds=${args.defaultSelectedRowIds}
    .selectedRowIds=${args.selectedRowIds}
    .selectAllAriaLabel=${args.selectAllAriaLabel}
  ></obc-table>`;
};

export const Primary: Story = {
  args: {},
};

export const Playground: Story = {
  args: {
    width: 320,
    height: 460,
    selectable: true,
    rowDivider: true,
    striped: false,
    narrowHeader: false,
    showHeader: true,
    selectAllAriaLabel: 'Select all table items',
    defaultSelectedRowIds: ['1', '4'],
    columns: playgroundColumns,
    data: playgroundData,
  },
  argTypes: {
    columns: {
      table: {disable: true},
    },
    data: {
      table: {disable: true},
    },
    selectedRowIds: {
      table: {disable: true},
    },
    width: {
      control: {type: 'range', min: 200, max: 900, step: 10},
    },
    height: {
      control: {type: 'range', min: 240, max: 900, step: 10},
    },
    selectable: {
      control: {type: 'boolean'},
    },
    rowDivider: {
      control: {type: 'boolean'},
    },
    striped: {
      control: {type: 'boolean'},
    },
    narrowHeader: {
      control: {type: 'boolean'},
    },
    showHeader: {
      control: {type: 'boolean'},
    },
    defaultSelectedRowIds: {
      control: {type: 'object'},
    },
    selectAllAriaLabel: {
      control: {type: 'text'},
    },
  },
  parameters: {
    controls: {expanded: true},
    docs: {
      description: {
        story:
          'Interactive playground for table selection, row styling, and header options.',
      },
    },
  },
  render: renderTable,
};

export const CheckboxCells: Story = {
  tags: ['skip-test'],
  args: {
    columns: [
      {label: 'Name', key: 'name'},
      {label: 'Track', key: 'track'},
      {label: 'Action', key: 'action'},
    ],
    data: [
      {
        id: '0',
        name: {type: ObcTableCellType.Regular, title: 'Stella', text: 'Brown'},
        track: {
          type: ObcTableCellType.Checkbox,
          status: CheckboxStatus.checked,
          label: '',
        },
        action: {type: ObcTableCellType.Button, text: 'Open'},
      },
      {
        id: '1',
        name: {type: ObcTableCellType.Regular, title: 'Aurora', text: 'Doe'},
        track: {
          type: ObcTableCellType.Checkbox,
          status: CheckboxStatus.unchecked,
          label: '',
        },
        action: {type: ObcTableCellType.Button, text: 'Details'},
      },
      {
        id: '2',
        name: {type: ObcTableCellType.Regular, title: 'Nimbus', text: 'Jane'},
        track: {
          type: ObcTableCellType.Checkbox,
          status: CheckboxStatus.mixed,
          label: '',
        },
        action: {type: ObcTableCellType.Button, text: 'Open'},
      },
      {
        id: '3',
        name: {type: ObcTableCellType.Regular, title: 'Dock', text: 'Disabled'},
        track: {
          type: ObcTableCellType.Checkbox,
          status: CheckboxStatus.checked,
          disabled: true,
          label: '',
        },
        action: {type: ObcTableCellType.Button, text: 'Open'},
      },
    ],
  },
};

export const TagMultiTagCells: Story = {
  args: {
    columns: [
      {label: 'Name', key: 'name'},
      {label: 'Status', key: 'status'},
      {label: 'Tags', key: 'tags'},
      {label: 'Action', key: 'action'},
    ],
    data: [
      {
        id: '0',
        name: {type: ObcTableCellType.Regular, title: 'Stella', text: 'Brown'},
        status: {
          type: ObcTableCellType.Tag,
          tag: {
            id: 'active',
            label: 'Active',
            color: TagColor.green,
          },
        },
        tags: {
          type: ObcTableCellType.Tag,
          wrap: true,
          tags: [
            {id: 'priority', label: 'Priority', color: TagColor.red},
            {id: 'eta', label: 'ETA 12:40', color: TagColor.blue},
          ],
        },
        action: {type: ObcTableCellType.Button, text: 'Open'},
      },
      {
        id: '1',
        name: {type: ObcTableCellType.Regular, title: 'Aurora', text: 'Doe'},
        status: {
          type: ObcTableCellType.Tag,
          tag: {
            id: 'attention',
            label: 'Attention',
            color: TagColor.yellow,
            hasIcon: true,
            icon: html`<obi-placeholder></obi-placeholder>`,
          },
        },
        tags: {
          type: ObcTableCellType.Tag,
          tags: [
            {id: 'eta', label: 'ETA 12:40', color: TagColor.cyan},
            {
              id: 'alarm',
              label: 'Alarm',
              color: TagColor.orange,
              hasIcon: true,
              icon: html`<obi-placeholder></obi-placeholder>`,
            },
            {id: 'nav', label: 'Nav', color: TagColor.teal},
          ],
        },
        action: {
          type: ObcTableCellType.Button,
          text: 'Disabled',
          disabled: true,
        },
      },
    ],
  },
};

export const HorizontalBarCells: Story = {
  args: {
    columns: [
      {label: 'Name', key: 'name'},
      {label: 'Load', key: 'load'},
      {label: 'Action', key: 'action'},
    ],
    data: [
      {
        id: '0',
        name: {type: ObcTableCellType.Regular, title: 'Stella', text: 'Brown'},
        load: {
          type: ObcTableCellType.HorizontalBar,
          value: 45,
          setpoint: 60,
        },
        action: {type: ObcTableCellType.Button, text: 'Open'},
      },
      {
        id: '1',
        name: {type: ObcTableCellType.Regular, title: 'Aurora', text: 'Doe'},
        load: {
          type: ObcTableCellType.HorizontalBar,
          value: 70,
          setpoint: 80,
        },
        action: {type: ObcTableCellType.Button, text: 'Details'},
      },
    ],
  },
};

export const SelectableTable: Story = {
  tags: ['skip-test'],
  args: {
    selectable: true,
    columns: [
      {label: 'Name', key: 'name'},
      {label: 'Track', key: 'track'},
      {label: 'Action', key: 'action'},
    ],
    data: [
      {
        id: '0',
        name: {type: ObcTableCellType.Regular, title: 'Stella', text: 'Brown'},
        track: {
          type: ObcTableCellType.Checkbox,
          status: CheckboxStatus.checked,
        },
        action: {type: ObcTableCellType.Button, text: 'Open'},
      },
      {
        id: '1',
        name: {type: ObcTableCellType.Regular, title: 'Aurora', text: 'Doe'},
        track: {
          type: ObcTableCellType.Checkbox,
          status: CheckboxStatus.unchecked,
        },
        action: {type: ObcTableCellType.Button, text: 'Details'},
      },
      {
        id: '2',
        name: {type: ObcTableCellType.Regular, title: 'Nova', text: 'Lane'},
        track: {
          type: ObcTableCellType.Checkbox,
          status: CheckboxStatus.checked,
        },
        action: {type: ObcTableCellType.Button, text: 'Open'},
      },
      {
        id: '3',
        name: {type: ObcTableCellType.Regular, title: 'Orion', text: 'Reed'},
        track: {
          type: ObcTableCellType.Checkbox,
          status: CheckboxStatus.unchecked,
        },
        action: {type: ObcTableCellType.Button, text: 'Details'},
      },
    ],
  },
};

export const RowDivider: Story = {
  args: {
    rowDivider: true,
  },
};

export const NarrowHeader: Story = {
  args: {
    narrowHeader: true,
  },
};

export const Striped: Story = {
  args: {
    striped: true,
  },
};

export const VerticalData: Story = {
  args: {
    data: meta.args!.data!.map((row) => {
      return {
        ...row,
        name: {
          ...row.name,
          vertical: true,
        },
      };
    }),
  },
};

const updatedAt = [
  '02/11/2026 09:12:45',
  '01/11/2026 17:40:02',
  '31/10/2026 06:05:59',
  '30/10/2026 23:59:00',
  '29/10/2026 12:00:30',
];

/** Date over time, right-aligned, in the label text styles. */
export const VerticalRightAlignedLabel: Story = {
  args: {
    data: meta.args!.data!.map((row, index) => {
      const [date, time] = updatedAt[index].split(' ');
      return {
        ...row,
        updated: {
          type: ObcTableCellType.Regular,
          vertical: true,
          align: 'right',
          neutral: true,
          noWrap: true,
          title: date,
          titleTypography: ObcTableCellTypography.label,
          text: time,
          textTypography: ObcTableCellTypography.labelActive,
        },
      };
    }),
    columns: [
      ...meta.args!.columns!.slice(0, 2),
      {label: 'Updated', key: 'updated'},
    ],
  },
};

export const OverrideColumnSize: Story = {
  render: (args) => {
    return html` <style>
        obc-table::part(grid) {
          grid-template-columns: 1fr min-content min-content 1fr;
        }
      </style>
      <obc-table
        .data=${args.data}
        .columns=${args.columns}
        .rowDivider=${args.rowDivider}
      ></obc-table>`;
  },
};

export const FullHeightCase: Story = {
  args: {
    rowDivider: true,
  },
  render: (args) => {
    return html` <obc-table
      style="height: 400px;"
      .data=${args.data}
      .columns=${args.columns}
      .rowDivider=${args.rowDivider}
    ></obc-table>`;
  },
};

export const SmallHeightCase: Story = {
  render: (args) => {
    return html` <obc-table
      style="height: 200px;"
      .data=${args.data}
      .columns=${args.columns}
      .rowDivider=${args.rowDivider}
    ></obc-table>`;
  },
};

export const AddingData: Story = {
  tags: ['skip-test'],
  args: {},
  play: async ({canvasElement}) => {
    const table = canvasElement.querySelector('obc-table') as ObcTable;
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const newRow = {
      id: '5',
      name: {type: ObcTableCellType.Regular, title: 'Doe', text: 'Jr. John'},
      age: {type: ObcTableCellType.Regular, text: '5'},
      icon: {
        type: ObcTableCellType.LargeIcon,
        icon: html`<obi-placeholder></obi-placeholder>`,
      },
      city: {type: ObcTableCellType.Regular, text: 'New York City'},
    };
    const newData = [...table.data, newRow];
    table.data = newData;
  },
};

export const RemovingData: Story = {
  tags: ['skip-test'],
  args: {},
  play: async ({canvasElement}) => {
    const table = canvasElement.querySelector('obc-table') as ObcTable;
    await new Promise((resolve) => setTimeout(resolve, 1000));
    table.data = table.data.slice(0, -1);
  },
};

const newNames = [
  'Jones',
  'Garcia',
  'Miller',
  'Davis',
  'Rodriguez',
  'Martinez',
  'Hernandez',
  'Lopez',
  'Gonzalez',
  'Wilson',
  'Anderson',
  'Thomas',
  'Taylor',
  'Moore',
  'Jackson',
  'Martin',
  'Lee',
  'Perez',
  'Thompson',
  'White',
  'Harris',
  'Sanchez',
  'Clark',
  'Ramirez',
  'Lewis',
  'Robinson',
  'Walker',
  'Young',
  'Allen',
  'King',
  'Wright',
  'Scott',
  'Torres',
  'Nguyen',
  'Hill',
  'Flores',
  'Green',
  'Adams',
  'Nelson',
  'Baker',
  'Hall',
  'Rivera',
  'Campbell',
  'Mitchell',
  'Carter',
  'Roberts',
];

export const Interactive: Story = {
  tags: ['skip-test'],
  args: {
    rowDivider: false,
    striped: true,
  },
  render: (args, {canvasElement}) => {
    return html`
      <div
        style="display: flex; gap: 10px; flex-direction: column; height: 100%;"
      >
        <button
          @click=${() => {
            const table = canvasElement.querySelector('obc-table') as ObcTable;
            table.data = table.data.slice(0, -1);
          }}
        >
          Remove a row
        </button>
        <button
          @click=${() => {
            const table = canvasElement.querySelector('obc-table') as ObcTable;
            const nextId = table.data.length + 1;
            const newName = newNames[nextId % newNames.length];
            table.data = [
              ...table.data,
              {
                id: nextId.toString(),
                name: {
                  type: ObcTableCellType.Regular,
                  title: newName,
                  text: newName,
                },
                age: {
                  type: ObcTableCellType.Regular,
                  text: Math.floor(Math.random() * 100).toString(),
                },
                icon: {
                  type: ObcTableCellType.LargeIcon,
                  icon: html`<obi-placeholder></obi-placeholder>`,
                },
                city: {
                  type: ObcTableCellType.Regular,
                  text: 'New York City' + nextId,
                },
              },
            ];
          }}
        >
          Add a row
        </button>
        <button
          @click=${() => {
            const index = Math.floor(Math.random() * args.data.length);
            const row = args.data[index];
            const newNameIndex = Math.floor(Math.random() * newNames.length);
            const newName = newNames[newNameIndex];
            row.name!.title! = newName;
            row.name!.text! = newName;
            const newData = [...args.data];
            const table = canvasElement.querySelector('obc-table') as ObcTable;
            table.data = newData;
          }}
        >
          Move a row
        </button>
        <obc-table
          style="height: 100%; min-height: 0;"
          .data=${args.data}
          .columns=${args.columns}
          .rowDivider=${args.rowDivider}
          .striped=${args.striped}
        ></obc-table>
      </div>
    `;
  },
};

interface HierarchyNode {
  id: string;
  system: string;
  location: string;
  state: string;
  members?: HierarchyNode[];
}

const systemTree: HierarchyNode[] = [
  {
    id: 'propulsion',
    system: 'Propulsion',
    location: 'Engine room',
    state: 'Running',
    members: [
      {
        id: 'main-engine',
        system: 'Main engine',
        location: 'Engine room',
        state: 'Running',
        members: [
          {
            id: 'lube-oil',
            system: 'Lube oil',
            location: 'Engine room',
            state: 'Nominal',
          },
          {
            id: 'cooling-water',
            system: 'Cooling water',
            location: 'Engine room',
            state: 'Nominal',
          },
        ],
      },
      {
        id: 'shaft-generator',
        system: 'Shaft generator',
        location: 'Engine room',
        state: 'Standby',
      },
    ],
  },
  {
    id: 'power',
    system: 'Power',
    location: 'Switchboard',
    state: 'Running',
    members: [
      {
        id: 'aux-engine-1',
        system: 'Aux engine 1',
        location: 'Switchboard',
        state: 'Running',
      },
      {
        id: 'aux-engine-2',
        system: 'Aux engine 2',
        location: 'Switchboard',
        state: 'Stopped',
      },
    ],
  },
  {
    id: 'ballast',
    system: 'Ballast',
    location: 'Pump room',
    state: 'Idle',
  },
];

const collapsedRowIds = new Set<string>(['power']);

const hierarchyRows = (
  nodes: HierarchyNode[],
  level = 0,
  parentId?: string
): ObcTableRow[] => {
  const rows: ObcTableRow[] = [];
  for (const node of nodes) {
    const expanded = !collapsedRowIds.has(node.id);
    rows.push({
      id: node.id,
      parentId,
      level,
      expandable: (node.members?.length ?? 0) > 0,
      expanded,
      system: {type: ObcTableCellType.Regular, text: node.system},
      location: {type: ObcTableCellType.Regular, text: node.location},
      state: {type: ObcTableCellType.Regular, text: node.state, neutral: true},
    });
    if (expanded && node.members) {
      rows.push(...hierarchyRows(node.members, level + 1, node.id));
    }
  }
  return rows;
};

const compareCellText = (a: ObcTableCellData, b: ObcTableCellData) => {
  const text = (value: ObcTableCellData) =>
    value?.type === ObcTableCellType.Regular ? String(value.text ?? '') : '';
  return text(a).localeCompare(text(b));
};

export const Hierarchy: Story = {
  args: {
    width: 700,
    columns: [
      {
        label: 'System',
        key: 'system',
        sortable: true,
        compareFunction: compareCellText,
      },
      {label: 'Location', key: 'location'},
      {label: 'State', key: 'state'},
    ],
  },
  parameters: {
    docs: {
      description: {
        story:
          'Rows form a tree through `parentId` and `level`. The table draws the indent and the chevron and reports `expand-toggle`; the story owns which rows are collapsed and passes only the visible ones. Sorting the System column reorders each sibling set on its own, so a child never leaves its parent.',
      },
    },
  },
  render: (args) => {
    return html`<obc-table
      aria-label="Equipment"
      .data=${hierarchyRows(systemTree)}
      .columns=${args.columns}
      .striped=${true}
      @expand-toggle=${(e: ObcTableExpandToggleEvent) => {
        if (e.detail.expanded) {
          collapsedRowIds.delete(e.detail.rowId);
        } else {
          collapsedRowIds.add(e.detail.rowId);
        }
        (e.target as ObcTable).data = hierarchyRows(systemTree);
      }}
    ></obc-table>`;
  },
};

const cyclicRows = (): ObcTableRow[] => [
  {
    id: 'standalone',
    level: 0,
    system: {type: ObcTableCellType.Regular, text: 'Ballast'},
    parent: {type: ObcTableCellType.Regular, text: '—', neutral: true},
  },
  {
    id: 'pump-a',
    parentId: 'pump-b',
    level: 1,
    system: {type: ObcTableCellType.Regular, text: 'Pump A'},
    parent: {type: ObcTableCellType.Regular, text: 'pump-b', neutral: true},
  },
  {
    id: 'pump-b',
    parentId: 'pump-a',
    level: 1,
    system: {type: ObcTableCellType.Regular, text: 'Pump B'},
    parent: {type: ObcTableCellType.Regular, text: 'pump-a', neutral: true},
  },
];

export const CyclicHierarchy: Story = {
  args: {width: 700},
  parameters: {
    docs: {
      description: {
        story:
          'Regression guard. Both tables get the same three rows, two of which name each other as `parentId`. `sortWithinSiblings()` walks down from rows whose `parentId` is absent from the data, so the cycle yields no root; the rows it cannot reach are re-entered as a top-level sibling set instead of being dropped. Both tables list all three rows, in the sort order each is given. Make all three rows cyclic and all three still render.',
      },
    },
  },
  render: (args) => {
    const columns = (sorted: boolean) => [
      {
        label: 'System',
        key: 'system',
        ...(sorted
          ? {
              sortable: true as const,
              sortDirection: 'asc' as const,
              compareFunction: compareCellText,
            }
          : {}),
      },
      {label: 'Declared parentId', key: 'parent'},
    ];
    return html`<div style="display: grid; gap: 24px; width: ${args.width}px;">
      <div>
        <p>Unsorted</p>
        <obc-table
          aria-label="Unsorted equipment"
          .data=${cyclicRows()}
          .columns=${columns(false)}
        ></obc-table>
      </div>
      <div>
        <p>Sorted on System — the cyclic rows are recovered</p>
        <obc-table
          aria-label="Equipment sorted on System"
          .data=${cyclicRows()}
          .columns=${columns(true)}
        ></obc-table>
      </div>
    </div>`;
  },
};

const cycleWithDescendantRows = (): ObcTableRow[] => [
  {
    id: 'standalone',
    level: 0,
    system: {type: ObcTableCellType.Regular, text: 'Ballast'},
    parent: {type: ObcTableCellType.Regular, text: '—', neutral: true},
  },
  {
    id: 'pump-a',
    parentId: 'pump-b',
    level: 1,
    system: {type: ObcTableCellType.Regular, text: 'Pump A'},
    parent: {type: ObcTableCellType.Regular, text: 'pump-b', neutral: true},
  },
  {
    id: 'pump-b',
    parentId: 'pump-a',
    level: 1,
    system: {type: ObcTableCellType.Regular, text: 'Pump B'},
    parent: {type: ObcTableCellType.Regular, text: 'pump-a', neutral: true},
  },
  {
    id: 'pump-sensor',
    parentId: 'pump-a',
    level: 2,
    system: {type: ObcTableCellType.Regular, text: 'Pump sensor'},
    parent: {type: ObcTableCellType.Regular, text: 'pump-a', neutral: true},
  },
];

export const CycleWithDescendants: Story = {
  args: {width: 700},
  parameters: {
    docs: {
      description: {
        story:
          'Regression guard for the blast radius of a cycle. Pump sensor has one ordinary parent and is in no cycle, but its parent sits in one, so recovering only the cycle members would still lose it. All four rows render in both tables; Pump sensor stays under Pump A, because the recovered rows are walked, not flattened.',
      },
    },
  },
  render: (args) => {
    const columns = (sorted: boolean) => [
      {
        label: 'System',
        key: 'system',
        ...(sorted
          ? {
              sortable: true as const,
              sortDirection: 'asc' as const,
              compareFunction: compareCellText,
            }
          : {}),
      },
      {label: 'Declared parentId', key: 'parent'},
    ];
    return html`<div style="display: grid; gap: 24px; width: ${args.width}px;">
      <div>
        <p>Unsorted</p>
        <obc-table
          aria-label="Unsorted equipment"
          .data=${cycleWithDescendantRows()}
          .columns=${columns(false)}
        ></obc-table>
      </div>
      <div>
        <p>Sorted on System — the cycle and its descendant are recovered</p>
        <obc-table
          aria-label="Equipment sorted on System"
          .data=${cycleWithDescendantRows()}
          .columns=${columns(true)}
        ></obc-table>
      </div>
    </div>`;
  },
};
