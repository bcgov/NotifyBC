import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { VApp } from 'vuetify/components';
import App from '../src/App.vue';
import Login from '../src/components/login.vue';
import ComboTable from '../src/components/shared/combo-table.vue';
import vuetify from '../src/plugins/vuetify';

vi.mock('../src/components/shared/editor', () => ({
  default: { template: '<div>Editor</div>' },
}));
vi.mock('../src/components/shared/viewer', () => ({
  default: { props: ['item'], template: '<div>Viewing {{ item.name }}</div>' },
}));

const wrappers = [];

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount());
  localStorage.clear();
});

function mountConsole(component, options = {}) {
  const wrapper = mount(component, {
    attachTo: document.body,
    ...options,
    global: {
      plugins: [vuetify],
      ...options.global,
      stubs: { Login: true, RouterView: true, RouterLink: true, ...options.global?.stubs },
    },
  });
  wrappers.push(wrapper);
  return wrapper;
}

describe('console compatibility', () => {
  it('restores a previously selected theme', async () => {
    localStorage.setItem('notifyBcWebConsoleTheme', 'dark');
    const restored = await import('../src/plugins/vuetify.js?restore');
    expect(restored.default.theme.name.value).toBe('dark');
    restored.default.unmount();
  });

  it('switches and persists the theme using the Vuetify 4 API', async () => {
    await vuetify.theme.change('light');
    const wrapper = mountConsole(App, {
      global: { mocks: { $route: { name: 'home' } } },
    });

    await wrapper.find('.v-switch').trigger('click');
    expect(vuetify.theme.name.value).toBe('dark');
    expect(localStorage.getItem('notifyBcWebConsoleTheme')).toBe('dark');

    await wrapper.find('.v-switch').trigger('click');
    expect(vuetify.theme.name.value).toBe('light');
    expect(localStorage.getItem('notifyBcWebConsoleTheme')).toBe('light');
  });

  it('opens the login dialog and submits the entered credentials', async () => {
    const store = {
      authnStrategy: 'accessToken',
      role: 'Anonymous',
      getAuthenticationStrategy: vi.fn().mockResolvedValue(),
      login: vi.fn().mockResolvedValue(),
    };
    const Host = defineComponent({
      render: () => h(VApp, null, { default: () => h(Login) }),
    });
    const wrapper = mountConsole(Host, {
      global: { mocks: { $store: store }, stubs: { Login: false } },
    });
    await flushPromises();
    await wrapper.find('.v-btn').trigger('click');
    await flushPromises();
    const dialog = document.querySelector('.v-dialog');
    const inputs = dialog.querySelectorAll('input');
    inputs[0].value = 'user@example.test';
    inputs[0].dispatchEvent(new Event('input'));
    inputs[1].value = 'password';
    inputs[1].dispatchEvent(new Event('input'));
    const submit = [...dialog.querySelectorAll('button')].find(button => button.textContent.includes('Submit'));
    submit.click();
    await flushPromises();
    expect(store.login).toHaveBeenCalledWith({ email: 'user@example.test', password: 'password' });
    expect(wrapper.findComponent(Login).vm.dialog).toBe(false);
  });

  it('renders server data and opens and closes an expanded row', async () => {
    const store = {
      accessToken: '',
      notifications: { items: [{ id: '1', name: 'Example' }], totalCount: 1 },
      fetchItems: vi.fn().mockResolvedValue(),
    };
    const Host = defineComponent({
      render() {
        return h(VApp, null, {
          default: () => h(ComboTable, {
            model: 'notifications',
            headers: [{ title: 'Name', key: 'name' }],
            schema: {},
          }, {
            default: ({ props, viewItem }) => h('tr', null, [
              h('td', null, props.item.name),
              h('td', null, h('button', { class: 'view-item', onClick: () => viewItem(props) }, 'View')),
            ]),
          }),
        });
      },
    });
    const wrapper = mountConsole(Host, { global: { mocks: { $store: store } } });
    await flushPromises();
    expect(wrapper.text()).toContain('Example');
    expect(store.fetchItems).toHaveBeenCalled();

    await wrapper.find('.view-item').trigger('click');
    expect(wrapper.text()).toContain('Viewing Example');
    await wrapper.find('.view-item').trigger('click');
    expect(wrapper.text()).not.toContain('Viewing Example');
  });
});
