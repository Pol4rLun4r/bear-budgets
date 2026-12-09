// styles
import classes from './Sidebar.module.css';

// components
import MainOptions from './components/MainOptions';
import SecondaryOptions from './components/SecondaryOptions';

const Sidebar = () => {
    return (
        <nav className={classes.sideBar} data-collapsed="true">
            <MainOptions />
            <SecondaryOptions />
        </nav>
    )
}

export default Sidebar;