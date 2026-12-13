// mantine style
import '@mantine/core/styles.css';
import '@mantine/charts/styles.css';
import '@mantine/carousel/styles.css';
import '@mantine/notifications/styles.css';
import '@mantine/dates/styles.css';

// mantine components
import { createTheme, Modal, MantineProvider as Provider, ScrollArea, TextInput, v8CssVariablesResolver } from "@mantine/core";
import { Notifications } from '@mantine/notifications';
import { DatesProvider } from '@mantine/dates'

// styles
import notificationClasses from './notifications/Notifications.module.css';

// dayJS
import 'dayjs/locale/pt-br';

const theme = createTheme({
    fontFamily: 'primary_font',
    primaryColor: 'violet',
    defaultGradient: { from: 'violet', to: 'grape', deg: 45 },
    components: {
        Modal: Modal.extend({
            defaultProps: {
                padding: "lg",
                radius: "lg",
                centered: true,
                overlayProps: { backgroundOpacity: 0.55 },
                classNames: { inner: "app-modal-inner" }
            }
        }),
        TextInput: TextInput.extend({
            defaultProps: {
                radius: "lg"
            }
        }),
        ScrollArea: ScrollArea.extend({
            defaultProps: {
                scrollbarSize: 6,
                classNames: {
                    scrollbar: "app-scrollbar",
                    thumb: "app-scrollbar-thumb",
                    corner: "app-scrollbar-corner",
                },
            },
        }),
        ScrollAreaAutosize: ScrollArea.Autosize.extend({
            defaultProps: {
                scrollbarSize: 6,
                classNames: {
                    scrollbar: "app-scrollbar",
                    thumb: "app-scrollbar-thumb",
                    corner: "app-scrollbar-corner",
                },
            },
        }),
    }
})

const MantineProvider = ({ children }: { children: React.ReactNode }) => {
    return (
        <Provider
            cssVariablesResolver={v8CssVariablesResolver}
            defaultColorScheme='auto'
            theme={theme}
        >
            <DatesProvider settings={{ locale: 'pt-br', firstDayOfWeek: 0 }}>
                <Notifications
                    data-testid="app-notifications"
                    classNames={{ root: notificationClasses.notificationsRoot }}
                />
                {children}
            </DatesProvider>
        </Provider >
    )
}

export default MantineProvider;